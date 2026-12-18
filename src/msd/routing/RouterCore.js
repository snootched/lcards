/**
 * @fileoverview RouterCore — path-routing engine for MSD line overlays.
 *
 * Computes SVG paths between anchor points using Manhattan, smart (A\*), or
 * waypoint-guided routing.  Results are cached by a content-addressable key
 * and invalidated when config or obstacles change.
 */

import { lcardsLog } from '../../utils/lcards-logging.js';

// anchor_side/attach_side ('left'/'right'/'top'/'bottom') as outward unit
// vectors — unlike modeHint/modeHintLast ('xy'/'yx'), which only preserve an
// axis, these carry the actual departure/arrival direction. Used by both
// _computeManhattan (lead-out/lead-in stubs) and _computeGrid (direction-
// aware A* hint bias) — only ever consulted when a hint's source is
// genuinely 'anchor_side'/'attach_side' (not an explicit route_hint override
// or the geometry fallback, neither of which carry a real direction).
const CARDINAL_DIR = { left: [-1,0], right: [1,0], top: [0,-1], bottom: [0,1] };
/**
 * route: angled from a corner side (a bracket label's bar): the stub runs along the
 * edge the route hint names, away from the box. Start: route_hint xy runs
 * horizontally, yx vertically. End: route_hint_last xy arrives vertically, yx
 * horizontally. Only a hint set on the line counts; no corner or no hint: no stub.
 * @param {string} side @param {string} hint @param {'start'|'end'} end
 * @returns {number[] | null}
 */
function cornerStubDir(side, hint, end) {
  if (typeof side !== 'string' || !side.includes('-') || (hint !== 'xy' && hint !== 'yx')) return null;
  const [v, h] = side.split('-');
  const horizontal = end === 'start' ? hint === 'xy' : hint === 'yx';
  return horizontal ? [h === 'left' ? -1 : 1, 0] : [0, v === 'top' ? -1 : 1];
}
// Last-resort fallback only — every real request carries its own resolved
// `req.minStubLength` (see buildRouteRequest: `_resolvedGridResolution() *
// _minStubLengthFactor`), which is what stubLengthFor/cardinalStubLengthFor
// actually use. This flat constant was the ONLY floor before
// `min_stub_length_factor` existed — reported live as disproportionately
// large on a small viewBox (24 doesn't scale down the way grid_resolution's
// own viewBox-aware default already does), which is exactly what the
// factor-based floor now fixes. Kept as a bare fallback for the
// theoretical case a request reaches these functions without having gone
// through buildRouteRequest at all.
const MIN_STUB_LENGTH = 24; // viewBox units
// Sentinel returned by _computeCorridorRoutedAttempt (never a real route
// result) to tell its _computeCorridorRouted wrapper "a non-force member of
// this chain conflicted with the chain's own mandatory force channel(s) —
// drop it and retry force-only" — see _computeCorridorRouted's own comment.
// A Symbol, not a string/null, so it can never collide with a legitimate
// return value via `===`.
const RETRY_FORCE_ONLY = Symbol('retry-force-only');
// Default strength of _refineSmart's corner-shortfall scoring (see
// buildRouteRequest's own req.cornerRoomWeight comment) — ships > 0 so the
// LCARS-rounded-corner look is the out-of-the-box default, not an opt-in.
// Tuned empirically against a representative tight-detour scenario (a short
// route: manhattan "wall" forcing a real S-jog): the acceptance comparison
// (candidate cost + smart_min_improvement <= best cost) means a candidate's
// own added distance (often 20-60vb from the corrective-point bump a real
// repair requires — see _refineSmart's own candidate-generation comment)
// has to be offset by (shortfall reduction × this weight); below ~4 that
// rarely clears the bar and the corner stays squashed, at 4 and above the
// improvement is consistent and stable through at least 10x this value with
// no runaway/oscillation observed.
const DEFAULT_CORNER_ROOM_WEIGHT = 4;
// Floor for a single A* grid-cell step cost. A full-weight 'prefer' channel
// discount (_buildChannelCostGrid) is a large negative delta added to the
// base step cost of 1 — without a floor above zero, a strong enough
// discount could drive a cell's cost to zero or negative, breaking A*'s
// admissibility guarantee against the h() heuristic (line ~751) and risking
// non-optimal or non-terminating search behavior.
const MIN_STEP_COST = 0.05;

/**
 * Corner-radius-driven minimum leg length for a given request.
 * _applyCornerRounding clamps each corner's radius to half its shorter
 * adjacent segment length (RouterCore.js, cornerRadii loop) — a leg shorter
 * than 2x the configured corner radius silently caps the rendered rounding,
 * however large cornerRadius is actually set to. Scaling with cornerRadius
 * keeps the leg long enough to let the full configured radius render. Only
 * meaningful when the corner style actually renders an arc/chamfer — a
 * 'miter' line has no radius to make room for, so it always gets the bare
 * floor regardless of whatever cornerRadius happens to be configured
 * (harmless leftover from a style switch, previously charged the same
 * inflated reservation for no visual benefit).
 * @param {object} req
 * @returns {number}
 */
function stubLengthFor(req) {
  const floor = req.minStubLength ?? MIN_STUB_LENGTH;
  const usesRadius = req.cornerStyle === 'round' || req.cornerStyle === 'bevel';
  return usesRadius ? Math.max(floor, (req.cornerRadius || 0) * 2) : floor;
}

/**
 * One rounded corner of a route: cornerRadii[k] belongs to pts[k + 1].
 * @typedef {object} CornerRadius
 * @property {number} index - point index of the corner
 * @property {number} radius - corner radius actually used
 * @property {number} lenIn - available length on the incoming leg
 * @property {number} lenOut - available length on the outgoing leg
 * @property {object} [reverseCurve] - set on a bundle-entry corner pair (see _applyReverseCurves)
 */

/**
 * Pure "reverse curve" (S-curve lane-change) geometry — two tangent
 * circular arcs of one shared radius connecting a flow-axis-aligned line
 * to a parallel one offset by `d` on the cross axis, the same construction
 * used for road/rail lane-change transitions. Used by
 * `_buildBundleEntryReverseCurves` to let a bundle-entry lane-separation
 * jog target the FULL configured `corner_radius` regardless of how small
 * its own cross-axis offset is — a small `d` just sweeps a smaller portion
 * (`theta`) of the same-size circle, rather than being forced into a
 * smaller circle entirely (which is what a plain 90°-quarter-circle fillet
 * on the same short segment is stuck with — see "Cross-Axis-Aware
 * Corridor-Entry Nudge Sizing" in the architecture doc).
 *
 * Identities: `d = 2R(1-cosθ)` (cross-axis offset consumed), `L = 2R sinθ`
 * (flow-axis length consumed, split `flowHalf = R sinθ` on each side).
 * `θ` is capped at 90° — beyond that the curve's instantaneous
 * flow-direction component goes negative (a "hooked" S, not a clean lane
 * change), so `dArc = min(d, 2R)` and any excess (`dResidual`) is absorbed
 * as a plain straight cross-axis segment between the two arcs instead —
 * this degrades continuously into the old two-full-radius-fillets-plus-
 * gap shape once `d` is generous enough, not a separate code path.
 *
 * When the target radius doesn't fit in the available flow-axis room on
 * either side (`availFlowIn`/`availFlowOut`), re-derives from the room
 * constraint instead (`tan(θ/2) = d / L_total`, `L_total = 2×Lavail`),
 * shrinking `R` — never growing it past `targetR`, and converging toward a
 * hard corner as room shrinks toward zero. Returns `null` when there's
 * nothing to build (zero offset, zero target radius, or zero room).
 * @param {number} d - total cross-axis offset to cover
 * @param {number} targetR - the configured corner_radius (a ceiling, never exceeded)
 * @param {number} availFlowIn - flow-axis room available before the jog
 * @param {number} availFlowOut - flow-axis room available after the jog
 * @returns {{ R: number, theta: number, dResidual: number, flowHalf: number } | null}
 */
function reverseCurveGeometry(d, targetR, availFlowIn, availFlowOut) {
  if (!(d > 0) || !(targetR > 0)) return null;
  const Lavail = Math.max(0, Math.min(availFlowIn, availFlowOut));
  if (Lavail <= 0) return null;
  const dArc = Math.min(d, 2 * targetR);
  let theta = Math.acos(1 - dArc / (2 * targetR));
  let R = targetR;
  let flowHalf = R * Math.sin(theta);
  if (flowHalf > Lavail) {
    // Room-constrained: re-derive theta from the room budget itself
    // (tan(θ/2) = d / L_total, L_total = 2×Lavail — the standard reverse-
    // curve length/offset ratio identity), capped at 90° same as above,
    // then R follows from R·sinθ = Lavail (the room this theta actually
    // consumes, by construction).
    theta = Math.min(2 * Math.atan(dArc / (2 * Lavail)), Math.PI / 2);
    R = Lavail / Math.sin(theta);
    flowHalf = Lavail;
  }
  const achievedDArc = 2 * R * (1 - Math.cos(theta));
  const dResidual = Math.max(0, d - achievedDArc);
  return { R, theta, dResidual, flowHalf };
}

/**
 * Chain-consistency propagation factor for one line at one corridor
 * (Chain-Aware Corridor Lane Consistency, Phase 1). The existing
 * naturalSide/naturalLean sign convention is FRAME-FIXED — negative
 * cross-offset always means north/west, positive always means south/east
 * — regardless of which direction a line actually travels through a given
 * corridor or how that corridor is oriented. Two differently-oriented (or
 * oppositely-travelled) corridors' own "positive" therefore don't
 * necessarily mean the same physical side of a bundle; `k` corrects for
 * that by folding in both the corridor's own orientation and this line's
 * own flow direction across it, so a lean/side computed at one corridor
 * can be propagated to another via a plain multiplication (see
 * `_chainSideAssignment`).
 *
 * Deliberately a closed-form formula, not a case-by-case "classify this
 * turn as CW/CCW" branch: hand-reasoning about turn handedness is exactly
 * what produced a wrong answer during this mechanism's own design (an
 * eastbound->southbound turn's crossing-free mapping is NORTH->EAST,
 * SOUTH->WEST, not the reverse — confirmed independently by literally
 * constructing both candidate polylines and checking for a real
 * intersection). Reused as-is by Phase 2's `pairOrderHandedness` for the
 * analogous cross-LINE consistency problem — one formula, two call sites.
 * @param {number} flowSign - +1 if the line travels in the corridor's own
 *   increasing-flow-axis direction, -1 if decreasing, 0 if degenerate
 * @param {boolean} horizontal
 * @returns {number} -1, 0, or +1
 */
function corridorFlowFactor(flowSign, horizontal) {
  return flowSign * (horizontal ? 1 : -1);
}

/**
 * Binary (never magnitude) handedness between two corridors for a
 * SPECIFIC PAIR of lines (Chain-Aware Corridor Lane Consistency, Phase
 * 2): +1 if the pair's relative same-side order at `seed` should be
 * PRESERVED at `target` to stay non-crossing, -1 if it must be FLIPPED.
 * Takes each line's own already-computed `k` (corridorFlowFactor) at
 * both corridors — never a lean/offset MAGNITUDE, mirroring Phase 1's
 * own "sign only, never magnitude" discipline one level up (a line PAIR
 * instead of one line's own chain).
 *
 * UNVERIFIED as of this mechanism's initial implementation — a hand-
 * derived hypothesis, structurally consistent with Phase 1's own algebra
 * but not yet checked against literal geometry. Ships behind
 * `_pairwiseCrossCorridorOrder`'s shadow-mode verification (see that
 * method's own docblock) and must not decide a real lane assignment
 * until proven against constructed adversarial cases — this file's own
 * history (the CW/CCW correction cited above) is a direct warning
 * against trusting sign algebra like this without that check.
 * @param {number} kASeed
 * @param {number} kATarget
 * @param {number} kBSeed
 * @param {number} kBTarget
 * @returns {number} -1, 0, or +1
 */
function pairOrderHandedness(kASeed, kATarget, kBSeed, kBTarget) {
  return Math.sign((kASeed * kATarget) * (kBSeed * kBTarget)) || 0;
}

/**
 * Lead-out/lead-in stub length for the two BLIND-splice call sites
 * (_applyCardinalStubs, _computeManhattan's fallback): a fixed, unsearched
 * segment spliced onto the true endpoint before any A-star/crossing-cost
 * evaluation runs. Reserving a large corner-radius-driven length here means
 * that length can never be routed around anything — including another
 * line's already-registered crossing segment, no matter how strongly
 * crossing_avoid_bias is configured. `corner_radius_mode: 'forced'`
 * (opt-in) keeps today's guaranteed-full-radius behavior via
 * stubLengthFor(); the default, 'auto', always uses the bare floor instead,
 * leaving the search entirely free to decide the route — rendered corner
 * radius still targets the full configured value wherever the chosen
 * path's own leg lengths allow it (existing clamp in
 * _applyCornerRounding, untouched by this).
 *
 * Deliberately NOT used by _pushBundledApproachLegs's bundled-corridor lane
 * nudge (still plain stubLengthFor there): that leg is already
 * independently pathfound through the crossing-cost grid inside
 * _computeCorridorRouted's leg loop — it isn't a blind splice, so it isn't
 * an instance of this problem — and shrinking it has its own previously-
 * confirmed, unrelated regression (see that function's own comment).
 *
 * `minAutoLength` (only consulted in 'auto' mode) floors the bare
 * MIN_STUB_LENGTH against the router's own RESOLVED grid_resolution (see
 * RouterCore.prototype._resolvedGridResolution) — a stub shorter than one
 * grid cell lands its own landing point inside the same cell _computeGrid
 * would place the raw anchor in, triggering the same-grid-cell
 * short-circuit (see _computeGrid's own comment) for virtually every leg
 * immediately after the stub. Confirmed as a real, measured effect: on a
 * large viewBox using the scalable default grid_resolution (which can
 * reach up to 64, while MIN_STUB_LENGTH is a flat 24 regardless of canvas
 * size), a line's very first post-stub decision routinely had no real
 * grid cell of its own to search from, producing convoluted, hard-to-
 * predict detours instead of the direct route a genuinely free search
 * would find — worse, not better, than a shorter search would suggest.
 * Callers that can't cheaply resolve this (e.g. a caller with no `this`)
 * may omit it; MIN_STUB_LENGTH alone remains the floor.
 * @param {object} req
 * @param {number} [minAutoLength] - the router's resolved grid_resolution;
 *   only used in 'auto' cornerRadiusMode, ignored in 'forced'.
 * @returns {number}
 */
function cardinalStubLengthFor(req, minAutoLength) {
  // Explicit per-line override (`stub_length` in config) always wins,
  // bypassing both the 'forced'/'auto' branching below entirely — an
  // escape hatch for exactly the case the auto-floor's own docblock
  // above describes: a large scalable grid_resolution (up to 64 on a
  // big viewBox) can floor the mandatory stub far longer than a
  // specific line's own geometry actually needs, forcing it well past
  // where it would otherwise turn and into conflict with unrelated
  // nearby routes. No floor enforced on the user's own explicit value
  // beyond non-negative — going below one grid cell risks the same-cell
  // short-circuit this floor exists to prevent (see this function's own
  // docblock), but that's the user's own informed tradeoff to make once
  // they're reaching for this knob at all, the same way
  // corner_radius_mode:'forced' already opts out of the same floor.
  if (req.stubLength != null) return Math.max(0, req.stubLength);
  return req.cornerRadiusMode === 'forced' ? stubLengthFor(req) : Math.max(req.minStubLength ?? MIN_STUB_LENGTH, minAutoLength || 0);
}

// Fractions of [width, height] to add to `position` to get the box's actual
// top-left corner, matching MsdControlsRenderer._applyAttachmentOffset
// exactly (that one multiplies by literal width/height; these are the same
// offsets expressed as fractions so setOverlays can apply them directly to
// whatever size a given obstacle has). `position` is the point named by
// `attachment` — e.g. attachment:'center' means position is the box's
// CENTER, not its corner — so treating position as the top-left corner
// unconditionally (as setOverlays used to) registers the obstacle up to half
// the control's width/height away from where it's actually drawn.
const ATTACHMENT_OFFSET_FRAC = {
  'top-left': [0, 0],
  'top': [-0.5, 0],
  'top-center': [-0.5, 0],
  'top-right': [-1, 0],
  'left': [0, -0.5],
  'center': [-0.5, -0.5],
  'middle-center': [-0.5, -0.5],
  'right': [-1, -0.5],
  'bottom-left': [0, -1],
  'bottom': [-0.5, -1],
  'bottom-center': [-0.5, -1],
  'bottom-right': [-1, -1]
};

/**
 * Path-routing engine for MSD line overlays.
 *
 * Supports Manhattan basic routing, A\*-based smart routing through obstacles
 * and channels, and waypoint-guided routing.  Routes are cached in an LRU map
 * keyed on anchor positions, mode, and obstacle version.
 */
export class RouterCore {
  constructor(routingConfig, anchors, viewBox) {
    this.config = routingConfig || {};
    this.anchors = anchors || {};
    this.viewBox = viewBox;
    this._cache = new Map(); // key -> RouteResult
    this._cacheOrder = [];
    this._maxCache = 256;
    this._rev = 0; // increment to invalidate globally
    this._overlaysRef = null;
    this._obstacles = [];
    this._obsVersion = 0;
    this._gridCache = new Map(); // resolution|obsVersion -> occupancy grid
    // Separate from _gridCache: obstacle occupancy is global (every line sees
    // the same obstacles), but channel cost bias is opt-in per-line via
    // route_channels — folding it into the shared occupancy cache would leak
    // one line's prefer/avoid bias onto every other line at the same grid
    // resolution/viewBox. Keyed on the referencing line's own channel subset
    // (see _channelCostKey), not just resolution/viewBox.
    this._channelCostCache = new Map();
    // Keyed on the ASKING line's own id (a crossing entry never penalizes
    // its own owner — see _buildCrossingCostGrid) plus _registryVersion, not
    // _obsVersion: crossing/trunk registrations churn on essentially every
    // line recompute, and _obsVersion is reserved for structural
    // obstacle/viewBox changes — folding registry churn into it would force
    // _gridCache/_channelCostCache to rebuild as if obstacles changed every
    // time any line reroutes.
    this._crossingCostCache = new Map();
    this._channels = this._normalizeChannels(this.config.channels || {});
    // NOTE: bundling lane assignment is deliberately NOT tracked in any
    // stored map — it's derived fresh from trunk membership on every use
    // (see _trunkLaneAssignment for why statefulness here broke
    // discovery-loop convergence).

    // Debug logging for channel detection
    if (this._channels.length > 0) {
      lcardsLog.debug(`[RouterCore] Loaded ${this._channels.length} channels:`,
        this._channels.map(c => `${c.id}(${c.mode})`).join(', '));
    } else {
      lcardsLog.debug('[RouterCore] No channels loaded. Config.channels:', this.config.channels);
    }

    // Multiplier applied to the resolved grid_resolution to derive the
    // minimum mandatory stub length (see stubLengthFor/cardinalStubLengthFor
    // and buildRouteRequest's own req.minStubLength) — replaces the old flat
    // MIN_STUB_LENGTH=24 floor, which didn't scale with viewBox/grid size at
    // all and was reported disproportionately large on a small viewBox.
    // Default 1 reproduces today's "at least one grid cell" cardinal-stub
    // floor exactly (that floor already used raw grid_resolution before this
    // factor existed); values > 1 also extend the SAME scaling to the
    // corner-radius-driven floor (previously flat 24 there too).
    this._minStubLengthFactor = Number(this.config.min_stub_length_factor ?? 1);
    this._channelForcePenalty = Number(this.config.channel_force_penalty || 800);
    this._channelAvoidMultiplier = Number(this.config.channel_avoid_multiplier || 1.0);
    // NOTE: the old channel "shaping" knobs (channel_target_coverage,
    // channel_shaping_max_attempts, channel_shaping_span,
    // channel_min_coverage_gain) were removed — the post-hoc path-shaping
    // pass they configured was replaced by the per-cell A* cost bias
    // (_buildChannelCostGrid) and the real-cost corridor comparison
    // (_computeCorridorRouted), which have no equivalent parameters.

    // Trunk-and-branch: lines whose paths happen to run close and parallel
    // spontaneously bundle together (cable-raceway aesthetic), branching
    // apart only where their destinations actually diverge. Channels are
    // unified into this as "pre-seeded" trunks — always known in advance,
    // discoverable by any line whether or not it lists them in its own
    // route_channels — so a config channel and a trunk discovered from an
    // already-routed line's own path are the same shape and go through the
    // same leg-composition machinery (_computeCorridorRouted). See
    // _discoverTrunkCandidates/_registerLineSegments for the two halves of
    // the mechanism (finding a trunk to join; growing the registry after a
    // line finishes routing).
    this._trunkBundlingEnabled = this.config.trunk_bundling_enabled !== false;
    this._trunkProximity = Number(this.config.trunk_proximity ?? 32);
    this._trunkMinOverlap = Number(this.config.trunk_min_overlap ?? 60);
    this._trunkMinLength = Number(this.config.trunk_min_length ?? 60);
    this._trunkMaxJoinCandidates = Number(this.config.trunk_max_join_candidates ?? 2);
    this._trunkBundleWeight = Number(this.config.trunk_bundle_weight ?? 0.5);
    // Caps the DISTANCE credited toward a discovered trunk's own cost
    // discount (_corridorDelta, mode:'prefer' + origin:'discovered' only —
    // never a user-AUTHORED prefer channel, an explicit, deliberate config
    // choice this cap has no business second-guessing). Without a cap, the
    // discount (trunk_bundle_weight * distance ridden) is architecturally
    // unbounded: any sufficiently long trunk-ride can "buy" an arbitrary
    // number of extra local bends elsewhere in the SAME route, since
    // bendsWeight (cost_defaults.bend, default 10 FLAT per bend) never
    // scales with how long the credited ride is.
    //
    // Originally shipped at 2000 ("well beyond any realistic single-
    // viewBox corridor length") specifically because no concrete repro
    // existed yet to calibrate a tighter value against. One now does: a
    // live report where a line with no need to bundle at all (its own
    // plain, 1-bend path already reached its destination) detoured into
    // an UNRELATED discovered trunk purely to farm its discount — 3 extra
    // bends (a flat +30 cost) bought by a ~587px ride at weight 0.5
    // (-293.5 cost), an 8.75x return that made the honest plain route look
    // net-costlier despite being strictly simpler. A cap in the ~75-200px
    // range reproducibly restores the plain route as cheapest for that
    // exact case (tested via direct cost-comparison instrumentation, not
    // just the resulting shape) without disturbing any existing discovered-
    // trunk bundling test in this suite; 150 sits centrally in that range.
    // Still explicit-channel-exempt (see this constant's own guard at its
    // one call site) — a user's own long, deliberately-authored `channels:`
    // corridor (e.g. this project's own channel_2/channel_3 fixtures,
    // ridden for 800+px) is entirely unaffected by this default.
    this._trunkBundleDiscountCap = Number(this.config.trunk_bundle_discount_cap ?? 150);
    this._trunkLineSpacing = Number(this.config.trunk_line_spacing ?? 8);
    // Cap on how many discovery passes AdvancedRenderer's seed loop will run
    // before giving up on reaching a fixed point (see _registryVersion) —
    // guarantees termination even under a rare near-tie oscillation between
    // two candidate joins. Read here so it travels with the rest of the
    // trunk config rather than living only in the renderer.
    this._trunkDiscoveryMaxPasses = Number(this.config.trunk_discovery_max_passes ?? 4);
    // Seeded eagerly, same reasoning as _channels itself: bounds are static
    // config known at construction, so there's no lazy-rebuild story needed.
    // origin/sourceLineId/runIndex distinguish a config-sourced trunk (never
    // purged, never merges away) from one discovered at runtime from a
    // line's own routed path (purged/re-registered on that line's recompute
    // — see _purgeTrunksForLine).
    // members tracks each contributing line's OWN flow-axis sub-span
    // (Map<lineId, [lo, hi]>) so a trunk's overall bounds can be correctly
    // shrunk when one contributor is purged without discarding every other
    // contributor's extension (see _recomputeTrunkBounds) — a bare
    // Math.min/max accumulation with no per-contributor bookkeeping would
    // let the originating line's own recompute silently erase another
    // line's join. _baseX*/_baseY* preserve a channel's own configured
    // bounds so purging every joining line still leaves the channel at its
    // authored size, never smaller.
    this._trunks = this._seedTrunksFromChannels();
    // Bumped only when _trunks/_crossings actually mutate (see
    // _purgeLineRegistrations/_registerLineSegments) and folded into
    // _cacheKey. This is what lets a line whose upstream trunk/crossing
    // dependencies changed since its own last computation get forced to
    // recompute — without it, a repeated discovery pass over unchanged
    // requests would just keep hitting the route cache and never re-examine
    // newly-registered trunks from other lines.
    this._registryVersion = 0;

    // Crossing avoidance: a soft per-cell cost penalty (see
    // _buildCrossingCostGrid) discourages a line's path from cutting
    // orthogonally across another already-routed line's segment — traces
    // shouldn't cross unless there's a real reason to. Separate registry
    // from _trunks: bundling only cares about long, "worth joining" runs
    // (trunk_min_length), but a short stub leg right off a control can
    // still be crossed by another line and must still be avoidable, so
    // crossing_min_length is deliberately much smaller.
    this._crossingAvoidEnabled = this.config.crossing_avoid_enabled !== false;
    this._crossingAvoidBias = Number(this.config.crossing_avoid_bias ?? 4);
    this._crossingMinLength = Number(this.config.crossing_min_length ?? 12);
    this._crossings = [];
    /** Every line's resolved corners ({ p, vInUnit, vOutUnit, radius, width }), by line: _arcClearanceToOthers */
    this._cornerArcs = new Map();
  }

  invalidate(id='*') {
    if (id === '*' ) {
      this._cache.clear();
      this._cacheOrder.length = 0;
      this._rev++;
    } else {
      // Cache keys are shaped "${id}@x1,y1-...", id first — brute force
      // purge by scan (startsWith, not includes: `id` is followed by `@`,
      // never preceded by it).
      for (const k of Array.from(this._cache.keys())) {
        if (k.startsWith(`${id}@`)) {
          this._cache.delete(k);
          const i = this._cacheOrder.indexOf(k);
          if (i >= 0) this._cacheOrder.splice(i,1);
        }
      }
    }
  }

  /**
   * Fresh channel-seeded trunk rows — used at construction and again by
   * setOverlays' registry reset (see below).
   * @returns {Array<object>}
   * @private
   */
  _seedTrunksFromChannels() {
    return this._channels.map(c => ({
      ...c,
      origin: 'channel',
      sourceLineId: null,
      runIndex: null,
      members: new Map(),
      _baseX1: c.x1, _baseY1: c.y1, _baseX2: c.x2, _baseY2: c.y2
    }));
  }

  setOverlays(overlays) {
    if (!Array.isArray(overlays)) return;
    if (overlays === this._overlaysRef) return;
    this._overlaysRef = overlays;
    // Rebuild obstacle list (overlays with obstacle:true)
    const obs = [];
    for (const ov of overlays) {
      if (!ov || !ov.id) continue;
      const raw = ov._raw || ov.raw || {};
      const isObstacle = raw.obstacle === true;
      if (!isObstacle) continue;
      // Determine bounds. Prefer size+position (raw.position / raw.size) else anchor if available.
      let x = 0, y = 0, w = 0, h = 0;
      // position: [x, y] or an anchor name (`anchor` is its older name); a control with no
      // size is drawn 100 x 100 (MsdControlsRenderer.resolveSize). Before, only an [x, y]
      // position with a size made an obstacle: a control placed by anchor name never did.
      const posRef = raw.position ?? (raw.type === 'control' ? raw.anchor : undefined);
      const pos = Array.isArray(posRef) ? posRef : (typeof posRef === 'string' ? this.anchors[posRef] : null);
      const size = Array.isArray(raw.size) ? raw.size : (raw.type === 'control' ? [100, 100] : null);
      if (Array.isArray(pos) && Array.isArray(size)) {
        const [px, py] = pos;
        [w,h] = size;
        // raw.position is the point named by attachment, not necessarily the
        // box's top-left corner (see ATTACHMENT_OFFSET_FRAC) — applying the
        // wrong corner here registers the obstacle up to half the control's
        // width/height away from where it's actually drawn, which can steer
        // the pathfinder around empty space (or through the real control).
        // A control with no attachment is centred on its position (MsdControlsRenderer's
        // default); a shape's position is always its top-left corner.
        const attachment = raw.attachment ?? (raw.type === 'shape' ? 'top-left' : 'center');
        const offset = ATTACHMENT_OFFSET_FRAC[attachment] || ATTACHMENT_OFFSET_FRAC['top-left'];
        x = px + offset[0] * w;
        y = py + offset[1] * h;
      } else if (raw.anchor && this.anchors[raw.anchor]) {
        const [ax,ay] = this.anchors[raw.anchor];
        x = ax - 1; y = ay - 1; w = 2; h = 2;
      } else continue;
      if (!Number.isFinite(x+y+w+h) || w <= 0 || h <= 0) continue;
      obs.push({ id: ov.id, x1: x, y1: y, x2: x + w, y2: y + h });
    }
    this._obstacles = obs;
    this._obsVersion++;
    // Invalidate grids & route cache referencing old obstacles
    this._gridCache.clear();
    this._channelCostCache.clear();
    // Reset DISCOVERED routing state along with the route cache: a new
    // overlay set is a new routing problem, and the converged bundle
    // arrangement is a genuine near-tie in some layouts — multiple stable
    // fixed points exist, and which one the discovery loop lands in
    // depends on which line registered first. Persisting discovered
    // trunks/crossings across config edits made that a function of EDIT
    // HISTORY (confirmed live: reordering two lines in the YAML editor
    // flipped a line between two equal-cost shapes, and the seeded state
    // was self-sustaining forever after). Resetting here makes each
    // config's outcome a pure function of the config + the sorted
    // discovery loop. Costs nothing extra in practice — the route cache
    // is already fully invalidated below, so every route recomputes on
    // the next render regardless; the loop just re-converges from clean
    // state. Channel rows are re-seeded (authored config, not history).
    this._trunks = this._seedTrunksFromChannels();
    this._crossings = [];
    this._cornerArcs = new Map();
    this._crossingCostCache.clear();
    this._registryVersion++;
    this.invalidate('*');
  }

  /**
   * Update the viewBox used for grid sizing/origin math (_computeGrid) and
   * route/grid cache keys. RouterCore otherwise captures `viewBox` once at
   * construction and never re-reads it — a live (non-remount) config update
   * that changes view_box would silently leave routed lines pinned to the OLD
   * origin/dimensions forever without this.
   * @param {[number,number,number,number]} viewBox - Resolved [minX, minY, width, height]
   */
  setViewBox(viewBox) {
    if (!Array.isArray(viewBox) || viewBox.length !== 4) return;
    const [x, y, w, h] = viewBox;
    if (![x, y, w, h].every(n => typeof n === 'number' && Number.isFinite(n))) return;
    const prev = this.viewBox;
    if (Array.isArray(prev) && prev.length === 4 &&
        prev[0] === x && prev[1] === y && prev[2] === w && prev[3] === h) {
      return; // unchanged - avoid pointless cache churn
    }
    this.viewBox = viewBox;
    // _cacheKey()/_computeGrid()'s gridKey already fold viewBox in, so stale
    // entries simply stop being matched - this clear is memory hygiene only
    // (_gridCache has no eviction policy, unlike the LRU-capped _cache).
    this._gridCache.clear();
    this._channelCostCache.clear();
    this.invalidate('*');
  }

  /**
   * Distance a point can travel in `dir` before leaving the routed viewBox
   * (minus a small margin so a stub doesn't render flush against the very
   * edge). A radius-driven stub length has no awareness of where the anchor
   * actually sits on the canvas — for an anchor already close to an edge
   * (e.g. anchor_side:'top' on a control near y=0), pushing the full stub
   * length in that direction can land past the edge entirely.
   * @param {number[]} point
   * @param {number[]} dir - one of CARDINAL_DIR's values
   * @returns {number}
   */
  _maxStubBeforeEdge(point, dir) {
    const vb = this.viewBox;
    if (!Array.isArray(vb) || vb.length !== 4) return Infinity;
    const [vx, vy, vw, vh] = vb;
    const margin = 2;
    if (dir[0] === -1) return point[0] - vx - margin;
    if (dir[0] === 1) return (vx + vw) - point[0] - margin;
    if (dir[1] === -1) return point[1] - vy - margin;
    if (dir[1] === 1) return (vy + vh) - point[1] - margin;
    return Infinity;
  }

  /**
   * Effective lead-out/lead-in stub length for a given direction, clamped so
   * it never pushes the stub point outside the routed viewBox. Shared by
   * _applyCardinalStubs (grid/smart) and _computeManhattan's stub fallback,
   * which both build lead-out/lead-in segments the same way. This is ONLY
   * the viewBox clamp — see _noOvershootStub for the separate, more
   * precise fix for overshoot/reversal (an earlier version conflated the
   * two into one "clamp against the other endpoint's raw coordinate"
   * heuristic, which broke once anchor/attach sides could interact more
   * subtly — see _noOvershootStub's docblock).
   * @param {number} desiredLength
   * @param {number[]} dir
   * @param {number[]} point - the endpoint the stub extends from
   * @returns {number}
   */
  _clampStubLength(desiredLength, dir, point) {
    const edgeLimit = this._maxStubBeforeEdge(point, dir);
    return Math.max(0, Math.min(desiredLength, edgeLimit));
  }

  /**
   * If extending `point` by `length` in `dir` would land past `otherPoint`'s
   * own coordinate on dir's axis (in dir's direction), shorten it to land
   * exactly even with otherPoint instead.
   *
   * `otherPoint` must be the OTHER endpoint's own already-stub-adjusted
   * position (e.g. p2s, not raw p2) — comparing against the raw endpoint
   * broke in two ways: when both anchor_side/attach_side land on the same
   * axis, each stub independently "safe" against the raw other point can
   * still end up on the wrong relative side of the OTHER stub once both are
   * applied (the two stubs interact, not just each stub vs. the raw point);
   * when a direction is perpendicular to the axis being checked, the raw
   * other point's coordinate on that axis is coincidental, not a real
   * constraint, and clamping against it shrinks the stub for no reason.
   * Comparing against the other stub's own resolved position handles both:
   * same-axis stubs correctly see each other's actual reach, and a
   * perpendicular stub's own axis is untouched by the other side at all so
   * its "other point" reference is unaffected by this distinction.
   * @param {number} length
   * @param {number[]} dir
   * @param {number[]} point - the endpoint this stub extends from
   * @param {number[]} otherPoint - the OTHER stub's own resolved endpoint
   * @returns {number}
   */
  _noOvershootStub(length, dir, point, otherPoint) {
    const axisIsX = dir[0] !== 0;
    const sign = axisIsX ? dir[0] : dir[1];
    const start = axisIsX ? point[0] : point[1];
    const otherCoord = axisIsX ? otherPoint[0] : otherPoint[1];
    const distToOther = otherCoord - start;
    // If the other point sits on the OPPOSITE side of us from the direction
    // we're traveling, it's behind us and can never be "passed" by moving
    // further away from it — e.g. anchor_side:'top' (moving to smaller y)
    // compared against an attach point far below (much larger y) has no
    // overshoot risk at all; treating that as an overshoot (an earlier
    // version of this check did) computes a nonsensical "corrected" length
    // using a reference point nowhere near where we're actually headed.
    if (Math.sign(distToOther) === -sign) return length;
    const wouldBe = start + sign * length;
    const overshoots = sign > 0 ? wouldBe > otherCoord : wouldBe < otherCoord;
    return overshoots ? Math.abs(distToOther) : length;
  }

  stats() {
    return {
      size: this._cache.size,
      max: this._maxCache,
      rev: this._rev,
      obstacles: this._obstacles.length,
      obsVersion: this._obsVersion,
      registryVersion: this._registryVersion,
      trunks: this._trunks.length,
      crossings: this._crossings.length
    };
  }

  /**
   * Extract channel array from overlay config
   * Consolidates access to route_channels vs routeChannels property
   * @param {object} raw - Raw overlay config
   * @returns {Array<string>} Array of channel IDs
   * @private
   */
  _getChannelArray(raw) {
    const channels = raw.route_channels || raw.routeChannels || [];
    // .slice() defensively — callers (e.g. _cacheKey) sort this array, and
    // without a copy that mutates the raw config's own route_channels array
    // in place (see _cacheKey's comment).
    return Array.isArray(channels) ? channels.slice() : [];
  }

  /**
   * Sorted, comma-joined key for the subset of a line's referenced channels
   * that actually contribute per-cell A* cost bias — 'prefer'/'avoid' only.
   * Force-mode channels contribute no per-cell bias (handled structurally as
   * mandatory-waypoint legs, see _computeForceRouted) so they're excluded
   * here even if referenced by the same line.
   * @param {string[]} channelIds - req.channels
   * @returns {string}
   * @private
   */
  _channelCostKey(channelIds) {
    if (!channelIds || !channelIds.length) return '';
    return channelIds
      .filter(id => this._channels.some(c => c.id === id && (c.mode === 'prefer' || c.mode === 'avoid')))
      .slice()
      .sort()
      .join(',');
  }

  /**
   * Debug introspection: get route info for an overlay ID
   * @param {string} overlayId - The overlay identifier
   * @returns {object|null} Route info with pts, d, meta, or null if not found
   */
  inspect(overlayId) {
    if (!overlayId) return null;
    const found = this._latestCacheEntries().get(overlayId);
    if (!found) return null;
    return {
      overlayId,
      pts: found.routeResult.pts || [],
      d: found.routeResult.d || '',
      meta: found.routeResult.meta || {},
      cacheKey: found.key
    };
  }

  /**
   * Debug introspection: like inspect(), but for every overlay currently in
   * the route cache at once — dumping a whole card's routing state in one
   * call instead of inspecting each line individually.
   * @returns {Array<object>} one entry per overlay id, same shape as inspect()
   */
  inspectAll() {
    return [...this._latestCacheEntries()].map(([overlayId, found]) => ({
      overlayId,
      pts: found.routeResult.pts || [],
      d: found.routeResult.d || '',
      meta: found.routeResult.meta || {},
      cacheKey: found.key
    }));
  }

  /**
   * Shared scan behind inspect()/inspectAll(): the LATEST cache entry for
   * every overlay id currently present in the route cache.
   *
   * Cache keys are formatted as: `${req.id}@${x1},${y1}-${x2},${y2}|...`,
   * including a trailing `RV:${_registryVersion}` component — a NEW key
   * (and thus a NEW, separate _cache entry) every time a line recomputes
   * across a multi-pass trunk-discovery convergence loop, even when its
   * endpoints/config never change. `_cache` is a plain Map with pure
   * append-only insertion order (`_cache.set` + `_cacheOrder.push`, no LRU
   * touch-on-read anywhere) — so EARLIER, not-yet-converged passes' entries
   * for the same overlay id stay in the map, in EARLIER iteration position,
   * until evicted at `_maxCache` (256). An old version of inspect() simply
   * `return`ed on the FIRST match, i.e. the OLDEST still-cached route for an
   * id — confirmed as a real, reported bug: live HA inspection during an
   * active multi-line convergence returned a route from a mid-convergence
   * pass (RV:2/3/7) while the actual rendered DOM (the final, converged
   * state) was already correct and different. This scans every entry and
   * keeps the LAST one seen per id — later Map-iteration position means
   * later insertion, i.e. the most recently computed route, matching what's
   * actually on screen.
   * @returns {Map<string, {key: string, routeResult: object}>}
   * @private
   */
  _latestCacheEntries() {
    const latest = new Map();
    for (const [key, routeResult] of this._cache.entries()) {
      const at = key.indexOf('@');
      if (at < 0) continue;
      latest.set(key.slice(0, at), { key, routeResult });
    }
    return latest;
  }

  /**
   * Debug introspection: a snapshot of every registered trunk row —
   * config-seeded channels and discovered (spontaneously-bundled) trunks
   * alike — with its own bounds, centerline, and current member set.
   * Read-only, no mutation (mirrors inspect()'s own discipline).
   * @returns {Array<object>}
   */
  trunks() {
    return this._trunks.map(t => ({
      id: t.id,
      origin: t.origin,
      direction: t.direction,
      sourceLineId: t.sourceLineId,
      // -1/0/1: which side of its own centerline the creator's true,
      // un-bundled geometry leans toward — the creator's own rendered
      // path always sits AT the centerline regardless (it can't move via
      // lane bookkeeping after the fact), so a nonzero value here without
      // the creator's own path actually being on that side is a sign its
      // shape is being forced there by something else (e.g. a mandatory
      // stub) rather than genuine routing need. null for a config channel
      // (no creator).
      creatorNaturalSide: t.sourceLineId ? (t.members?.get(t.sourceLineId)?.[2] ?? 0) : null,
      bounds: { x1: t.x1, y1: t.y1, x2: t.x2, y2: t.y2 },
      crossCenter: t.crossCenter ?? (t.direction === 'horizontal' ? (t.y1 + t.y2) / 2 : (t.x1 + t.x2) / 2),
      members: [...(t.members?.keys() ?? [])]
    }));
  }

  /**
   * Build a route request object with both entry and exit direction hints.
   * If route_hint_last is not specified and the destination is an overlay with attach_side,
   * auto-set route_hint_last based on attach_side (left/right → xy; top/bottom → yx).
   * If only route_hint_last is set, use it for the last segment, first segment is auto.
   * If neither is set, fallback to geometry-based auto.
   * @param {object} overlay - The overlay config object
   * @param {number[]} a1 - Start anchor [x, y]
   * @param {number[]} a2 - End anchor [x, y]
   * @returns {object} Route request with modeHint and modeHintLast
   */
  buildRouteRequest(overlay, a1, a2) {
    const raw = overlay._raw || overlay.raw || {};
    const fs = overlay.finalStyle || {};

    // Removed route_channel_mode - channels now define their own mode (prefer/avoid/force)

    let smoothingMode = (
      raw.smoothing_mode ||
      raw.corner_smoothing_mode ||
      fs.smoothing_mode ||
      this.config.smoothing_mode ||
      (this.config.smoothing && this.config.smoothing.mode) ||
      'none'
    ).toLowerCase();
    const allowedSmooth = ['none','chaikin'];
    if (!allowedSmooth.includes(smoothingMode)) {
      smoothingMode = 'none';
    }

    // Parse both first and last segment hints
    // Expected values: 'xy' (horizontal first) or 'yx' (vertical first)
    let modeHint = (raw.route_hint || '').toLowerCase().trim();
    let modeHintLast = (raw.route_hint_last || '').toLowerCase().trim();
    let hintSourceFirst = raw.route_hint ? 'explicit' : 'auto';
    let hintSourceLast = raw.route_hint_last ? 'explicit' : null;

    // DEBUG: Log parsed route hints
    if (modeHint || modeHintLast) {
      lcardsLog.debug(`[RouterCore] Line '${raw.id}': Parsed route_hint='${modeHint}' (source: ${hintSourceFirst}), route_hint_last='${modeHintLast}' (source: ${hintSourceLast || 'none'})`);
    }

    // Derive modeHint (first segment) from anchor_side, and modeHintLast
    // (last segment) from attach_side, whenever route_hint/route_hint_last
    // aren't set explicitly. This applies regardless of whether the
    // anchor/attach_to resolves to a real overlay with attachment-point
    // geometry or a plain point coordinate: a point anchor can't be
    // repositioned to "its right side", but the side still expresses a
    // routing-direction intent (leave/arrive from that side) on its own.
    // Corner values (top-left, etc.) and 'center' are ambiguous for a single
    // axis and fall through to the geometry-based fallback below.
    if (!modeHint) {
      const anchorSide = (raw.anchor_side || '').toLowerCase();
      if (anchorSide === 'left' || anchorSide === 'right') {
        modeHint = 'xy'; // first segment horizontal
        hintSourceFirst = 'anchor_side';
      } else if (anchorSide === 'top' || anchorSide === 'bottom') {
        modeHint = 'yx'; // first segment vertical
        hintSourceFirst = 'anchor_side';
      }
    }
    if (!modeHintLast) {
      const attachSide = (raw.attach_side || '').toLowerCase();
      if (attachSide === 'left' || attachSide === 'right') {
        modeHintLast = 'yx'; // final horizontal
        hintSourceLast = 'attach_side';
      } else if (attachSide === 'top' || attachSide === 'bottom') {
        modeHintLast = 'xy'; // final vertical
        hintSourceLast = 'attach_side';
      }
    }
    // Geometry-based first segment if not provided
    if (!modeHint) {
      const [x1, y1] = a1;
      const [x2, y2] = a2;
      if (Number.isFinite(x1+y1+x2+y2)) {
        const dx = Math.abs(x2 - x1);
        const dy = Math.abs(y2 - y1);
        modeHint = dx >= dy ? 'xy' : 'yx';
      } else {
        modeHint = 'xy'; // safe fallback
      }
      hintSourceFirst = 'geometry';
    }
    if (!modeHintLast) {
      modeHintLast = modeHint;
      if (!hintSourceLast) hintSourceLast = hintSourceFirst;
    }

    // Always-on (not gated behind an explicit route_hint) so anchor_side/
    // attach_side-derived hints — and whether they were actually recognized
    // as such — are visible without needing to set route_hint explicitly.
    lcardsLog.debug(`[RouterCore] Line '${raw.id}': anchor_side='${raw.anchor_side || ''}' -> modeHint='${modeHint}' (source: ${hintSourceFirst}), attach_side='${raw.attach_side || ''}' -> modeHintLast='${modeHintLast}' (source: ${hintSourceLast})`);

    const smoothingIterations = Number(
      raw.smoothing_iterations ||
      raw.corner_smoothing_iterations ||
      fs.smoothing_iterations ||
      this.config.smoothing_iterations ||
      (this.config.smoothing && this.config.smoothing.iterations) ||
      // a smoothing mode with no iterations set smooths once (the schema's default): 0 made it do nothing
      (smoothingMode !== 'none' ? 1 : 0)
    );
    const smoothingMaxPoints = Number(
      raw.smoothing_max_points ||
      fs.smoothing_max_points ||
      this.config.smoothing_max_points ||
      (this.config.smoothing && this.config.smoothing.max_points) ||
      160
    );

    // === Routing Mode Selection ===
    // Priority: explicit 'route' field > global default_mode > auto (= smart).
    // 'auto' always means full pathfinding — obstacle avoidance, trunk
    // bundling, crossing avoidance — regardless of whether obstacles or
    // channels happen to be present anywhere on the card. There is no more
    // conditional "upgrade": a line that wants the cheap, non-participating
    // alternative opts out explicitly with route: manhattan (no pathfinding,
    // no bundling, no crossing avoidance — a fixed 2-elbow shape) or
    // route: grid (pathfinding + bundling/crossing avoidance, without the
    // extra local-search refinement pass 'smart' adds on top). Both are
    // honored exactly as written now — an explicit manhattan/grid choice is
    // never silently overridden, unlike the old auto-upgrade behavior.
    let modeFull = (raw.route || '').toLowerCase().trim();
    if (!modeFull || modeFull === 'auto') {
      const globalDefault = (this.config.default_mode || '').toLowerCase().trim();
      modeFull = (globalDefault && globalDefault !== 'auto') ? globalDefault : 'smart';
    }

    return {
      id: overlay.id,
      a: a1,
      b: a2,
      modeFull,
      modeHint,
      modeHintLast,
      // Raw side strings (not just the axis-reduced modeHint/modeHintLast) —
      // _computeManhattan needs the actual left/right/top/bottom direction,
      // not just "this segment is horizontal/vertical", to depart/arrive on
      // the correct side instead of just the correct axis.
      anchorSide: (raw.anchor_side || '').toLowerCase(),
      attachSide: (raw.attach_side || '').toLowerCase(),
      _hintSourceFirst: hintSourceFirst,
      _hintSourceLast: hintSourceLast,
      avoidIds: Array.isArray(raw.avoid) ? raw.avoid.slice() : [],
      channels: this._getChannelArray(raw),
      // ?? not ||: corner_radius 0 means square corners (it became 34)
      cornerRadius: Number(raw.corner_radius ?? raw.cornerRadius ?? fs.corner_radius ?? 34),
      cornerStyle: (raw.corner_style || raw.cornerStyle || fs.corner_style || 'round').toLowerCase(),
      cornerRadiusMode: (raw.corner_radius_mode || raw.cornerRadiusMode || fs.corner_radius_mode || 'auto').toLowerCase(),
      // Explicit override for the mandatory cardinal stub length (vb
      // units) — see cardinalStubLengthFor's own comment. null/unset
      // means "use the existing auto/forced computation", not zero.
      stubLength: raw.stub_length != null ? Number(raw.stub_length) : (raw.stubLength != null ? Number(raw.stubLength) : null),
      // Resolved once per request (viewBox/grid_resolution/config are all
      // known here) rather than recomputed inside stubLengthFor/
      // cardinalStubLengthFor themselves — those are plain module functions
      // with no `this` access. See _minStubLengthFactor's own comment.
      minStubLength: this._resolvedGridResolution() * this._minStubLengthFactor,
      cornerAngle: Number(raw.corner_angle ?? raw.cornerAngle ?? fs.corner_angle ?? 45),
      smoothingMode,
      smoothingIterations,
      smoothingMaxPoints,
      clearance: Number(raw.clearance || this.config.clearance || 0),
      proximity: Number(raw.smart_proximity || this.config.smart_proximity || 0),
      // Per-line-overridable, mirrors `proximity` immediately above (not the
      // other four smart_* fields below, which are global-config-only) —
      // this is about a SPECIFIC line's own corner room, so a single line
      // needs to be able to opt out/tune independently of the card default.
      // `??` (not `||`, unlike `proximity` above) — DEFAULT_CORNER_ROOM_WEIGHT
      // ships > 0 (on by default: LCARS' rounded-corner look is the intended
      // out-of-the-box result, not something to discover and enable), so a
      // line/card explicitly setting 0 to opt OUT must not fall through to a
      // truthiness check that would silently re-enable it. See _refineSmart's
      // own corner-shortfall scoring for how this value is actually consumed.
      cornerRoomWeight: Number(raw.corner_room_weight ?? this.config.corner_room_weight ?? DEFAULT_CORNER_ROOM_WEIGHT),
      // Rendered stroke width (LineOverlay's own resolution order: style.width,
      // then the stroke_width alias, matching src/msd/overlays/LineOverlay.js).
      // Corner-rounding's cross-line clearance check was otherwise entirely
      // blind to it — a raw CENTERLINE gap can look "clear" while the two
      // lines' actual rendered edges already overlap, since neither line is
      // infinitely thin (see _distanceToNearestOtherLineSegment).
      width: Number(raw.style?.width ?? raw.style?.stroke_width ?? fs.width ?? 2),
      smart: {
        detourSpan: Number(this.config.smart_detour_span || 48),
        maxExtraBends: Number(this.config.smart_max_extra_bends || 3),
        minImprovement: Number(this.config.smart_min_improvement || 4),
        maxDetoursPerElbow: Number(this.config.smart_max_detours_per_elbow || 4)
      },
      waypoints: Array.isArray(raw.waypoints) ? raw.waypoints : [],
      _rev: this._rev
    };
  }

  _cacheKey(req) {
    const [x1,y1] = req.a;
    const [x2,y2] = req.b;
    // .slice() before sort — Array.prototype.sort mutates in place, and
    // req.channels' declared order is meaningful (force-channel chain
    // sequencing in _computeForceRouted uses route_channels' authored
    // order). Sorting it here for the cache key must not permanently
    // reorder the overlay's own raw config.
    const avoidKey = req.avoidIds.slice().sort().join(',');
    const chanKey = req.channels.slice().sort().join(',');
    // viewBox is included so a pan/resize (unchanged anchors/mode/obstacles)
    // can't hit a route cached under the previous origin/dimensions.
    const vb = this.viewBox || [0,0,400,200];
    // Manual-route waypoints (position AND any per-corner radius override)
    // aren't reflected by a/b (the line's endpoints) at all, so they must be
    // part of the key themselves — otherwise editing an interior waypoint
    // with endpoints unchanged risks serving a stale cached path. Empty for
    // every non-manual line (buildRouteRequest always sets waypoints: []),
    // so this is a no-op for the overwhelming majority of cache keys.
    const wpKey = req.waypoints && req.waypoints.length ? JSON.stringify(req.waypoints) : '';
    // RV (registryVersion) makes a repeated computePath call for the SAME
    // request recompute rather than cache-hit whenever any line's trunk/
    // crossing registration has mutated since this entry was cached — the
    // mechanism that lets a bounded discovery loop (see AdvancedRenderer
    // _discoverLineRoutes) converge without ever calling invalidate().
    return `${req.id}@${x1},${y1}-${x2},${y2}|${req.modeFull}|${req.modeHint}|A:${avoidKey}|C:${chanKey}|WP:${wpKey}|R:${req._rev}|O:${this._obsVersion}|P:${req.proximity}|CR:${req.cornerRadius}|CS:${req.cornerStyle}|CRM:${req.cornerRadiusMode}|CRW:${req.cornerRoomWeight}|SM:${req.smoothingMode}|SI:${req.smoothingIterations}|VB:${vb[0]},${vb[1]},${vb[2]},${vb[3]}|RV:${this._registryVersion}`;
  }

  /**
   * When anchor_side/attach_side resolves to a real cardinal direction
   * ('left'/'right'/'top'/'bottom'), build short, fixed lead-out/lead-in
   * stub points in that exact direction (same stubLengthFor()/logic
   * _computeManhattan uses for its own algorithm) and return a request whose
   * a/b are the *stub* endpoints — so whichever pathfinder runs between them
   * can't second-guess the required departure/arrival side, it just finds a
   * path between two points that are already offset the required way.
   * @param {object} req
   * @returns {{ stubReq: object, prefix: number[][], suffix: number[][] }}
   */
  _applyCardinalStubs(req) {
    const anchorDir = req._hintSourceFirst === 'anchor_side' ? CARDINAL_DIR[req.anchorSide]
      : (req.modeFull === 'angled' && req._hintSourceFirst === 'explicit' ? cornerStubDir(req.anchorSide, req.modeHint, 'start') : null);
    const attachDir = req._hintSourceLast === 'attach_side' ? CARDINAL_DIR[req.attachSide]
      : (req.modeFull === 'angled' && req._hintSourceLast === 'explicit' ? cornerStubDir(req.attachSide, req.modeHintLast, 'end') : null);
    if (!anchorDir && !attachDir) {
      return { stubReq: req, prefix: [], suffix: [] };
    }
    const stubLength = cardinalStubLengthFor(req, this._resolvedGridResolution());
    const [x1, y1] = req.a;
    const [x2, y2] = req.b;
    const p1 = [x1, y1];
    const p2 = [x2, y2];

    // Two-step clamp: first the viewBox edge (independent per stub), then
    // — using each stub's own edge-clamped position as the OTHER stub's
    // reference — shorten either stub that would otherwise land past where
    // the other one ends up (see _noOvershootStub).
    const anchorFull = anchorDir ? this._clampStubLength(stubLength, anchorDir, p1) : stubLength;
    const attachFull = attachDir ? this._clampStubLength(stubLength, attachDir, p2) : stubLength;
    const p1sFull = anchorDir ? [x1 + anchorDir[0]*anchorFull, y1 + anchorDir[1]*anchorFull] : p1;
    const p2sFull = attachDir ? [x2 + attachDir[0]*attachFull, y2 + attachDir[1]*attachFull] : p2;
    const anchorStub = anchorDir ? this._noOvershootStub(anchorFull, anchorDir, p1, p2sFull) : stubLength;
    const attachStub = attachDir ? this._noOvershootStub(attachFull, attachDir, p2, p1sFull) : stubLength;

    const p1s = anchorDir ? [x1 + anchorDir[0]*anchorStub, y1 + anchorDir[1]*anchorStub] : p1;
    const p2s = attachDir ? [x2 + attachDir[0]*attachStub, y2 + attachDir[1]*attachStub] : p2;
    return {
      stubReq: { ...req, a: p1s, b: p2s },
      prefix: anchorDir ? [p1] : [],
      suffix: attachDir ? [p2] : []
    };
  }

  computePath(req) {
    const key = this._cacheKey(req);
      const cached = this._cache.get(key);
      if (cached) {
        return { ...cached, meta: { ...cached.meta, cache_hit: true } };
      }
      let result;
      const mode = req.modeFull;
      // Force channels are mandatory; prefer channels/trunks are optional
      // candidates (see _computeCorridorRouted's own comment for why a
      // plain per-cell cost bias alone can't reliably pull a route toward
      // one). explicitCorridors is the same derivation _computeChannelRouted
      // used to do internally, hoisted up here so it can be merged with
      // discovered trunks below.
      const explicitCorridors = req.channels?.length > 0
        ? req.channels.map(id => this._channels.find(c => c.id === id && (c.mode === 'force' || c.mode === 'prefer'))).filter(Boolean)
        : [];
      const hasForceChannels = explicitCorridors.some(c => c.mode === 'force');

      // A cardinal anchor_side/attach_side ('left'/'right'/'top'/'bottom')
      // must be honored absolutely, regardless of routing mode — not just
      // biased. _computeManhattan already guarantees this for its own
      // algorithm via fixed lead-out/lead-in stub segments; do the same here
      // for grid/smart routing by pathfinding between the *stub* endpoints
      // and splicing the guaranteed-direction segments back on afterward —
      // so "left" always means "always departs/arrives from the left" no
      // matter what the pathfinder decides in between. Excluded: manual
      // (fully user-controlled via waypoints) and direct (meant to stay a
      // literal, unprocessed 2-point line). Corridor-routed lines
      // (_computeCorridorRouted) go through the SAME stub-eligible path —
      // it only ever applies the outer anchor_side/attach_side hint at the
      // true first/last leg boundary (every interior leg boundary uses
      // 'channel_axis' instead), so there's no risk of double-applying the
      // stub the way the old _computeWaypoint's internal _computeManhattan
      // fallback could.
      const { stubReq, prefix, suffix } = (mode !== 'manual' && mode !== 'direct')
        ? this._applyCardinalStubs(req)
        : { stubReq: req, prefix: [], suffix: [] };
      if (lcardsLog.enabled('debug')) lcardsLog.debug(`[RouterCore] Line '${req.id}': a=${JSON.stringify(req.a)} b=${JSON.stringify(req.b)} -> stubReq.a=${JSON.stringify(stubReq.a)} stubReq.b=${JSON.stringify(stubReq.b)} prefix=${JSON.stringify(prefix)} suffix=${JSON.stringify(suffix)}`);

      // Trunk-and-branch: discover any nearby, joinable trunks (config
      // channels the line never referenced, or runs already registered
      // from another line's finished route — see _discoverTrunkCandidates)
      // and merge them with the line's own explicit corridors. A discovered
      // trunk is never mandatory the way a force channel is — it's folded
      // into the same optional-candidate cost comparison prefer channels
      // already use below. A FORCE chain skips discovery entirely: the
      // chained result is used unconditionally (no cost comparison), so a
      // discovered trunk appended to it would become mandatory with no
      // vetting at all — confirmed to chain force-channel users through
      // each other's freshly-registered approach runs, zigzagging between
      // near-parallel corridors and never converging.
      const discoveredTrunks = (mode === 'smart' || mode === 'grid') && !hasForceChannels
        ? this._discoverTrunkCandidates(req.id, req.a, req.b, new Set(explicitCorridors.map(c => c.id)), explicitCorridors)
        : [];
      if (discoveredTrunks.length) {
        lcardsLog.debug(`[RouterCore] Line '${req.id}': discovered ${discoveredTrunks.length} joinable trunk(s): ${discoveredTrunks.map(t => `${t.id}(overlap=${t.overlap.toFixed(1)})`).join(', ')}`);
      }
      const corridors = this._mergeCorridors(explicitCorridors, discoveredTrunks, stubReq);
      const usesCorridorRouting = corridors.length > 0 && (mode === 'smart' || mode === 'grid');

      // Alternative corridor sets worth comparing on real cost, not just the
      // one full union tried until now: chaining through EVERY discovered
      // trunk together can cost more than joining just the single best one,
      // when 2+ trunks are each independently "close enough" to pass
      // discovery's proximity/overlap gates without actually being on the
      // same natural path. Confirmed in the field (real user report): a
      // line bundled with a short, off-axis trunk for part of its journey —
      // forcing an actual crossing of that trunk's own line on the way out
      // of it — even though a SECOND, better-aligned trunk alone already
      // covered the line's full journey end-to-end, more cheaply, with no
      // crossing at all.
      //
      // Tried solo regardless of `_isMember`: membership here only means
      // this line's own rendered path happened to run near that trunk's
      // centerline (_mergeOrRegisterTrunk's proximity match, evaluated
      // AFTER the fact against whatever route was actually chosen) — it is
      // NOT a record of a deliberate, cost-vetted join decision, and
      // confirmed in the field to arrive before the SECOND trunk is even
      // discovered (so a membership-based exclusion here never actually
      // triggers for exactly the config that motivated this fix). A
      // genuinely necessary multi-leg chain (e.g. a real horizontal/
      // vertical/horizontal journey, each leg its own trunk) is unaffected:
      // trying one of its trunks solo just produces a costlier, incomplete
      // route that the comparison below naturally rejects in favor of the
      // full chain — no special-casing needed, real cost already decides.
      const corridorOptions = discoveredTrunks.length > 1
        ? [corridors, ...discoveredTrunks.map(t => this._mergeCorridors(explicitCorridors, [t], stubReq))]
        : [corridors];

      try {
        lcardsLog.debug(`[RouterCore] Route '${req.id}': mode=${mode}, channels=${req.channels?.join(',') || 'none'}, hasForce=${hasForceChannels}`);

        // The "plain" candidate compared against corridor options (below)
        // must represent the route this line would take if it never used
        // any prefer/force channel at all — but stubReq still carries this
        // line's own req.channels through unmodified, and _buildChannelCostGrid's
        // per-cell 'prefer' discount applies to ANY _computeGrid call whose
        // req.channels names the channel, not just the leg actually
        // designated as the official crossing (see the 'channel_axis'
        // reversal fix's own comment above for the first place this same
        // broader characteristic bit). Confirmed as a second, real bug from
        // it: with turn_penalty lowered enough, the plain search wanders
        // toward the channel's bounds for an unearned discount (the
        // corridor is never actually entered — coveragePct stays 0), and
        // the extra bends it costs to chase that discount become cheap
        // enough to make crossing another line's route TWICE look net-
        // cheaper than the honest, direct, non-crossing shape. 'avoid'-mode
        // channel ids are deliberately kept (they're never chained into
        // explicitCorridors, so their repulsion is exactly what an honest
        // plain route should still respect) — only the mandatory/optional
        // chain candidates' own ids are stripped here.
        const explicitCorridorIds = new Set(explicitCorridors.map(c => c.id));
        const plainStubReq = explicitCorridorIds.size
          ? { ...stubReq, channels: (stubReq.channels || []).filter(id => !explicitCorridorIds.has(id)) }
          : stubReq;
        const computePlain = () => {
          if (mode === 'grid') return this._computeGrid(plainStubReq);
          const gridBase = this._computeGrid(plainStubReq, { smart: true });
          return gridBase ? this._refineSmart(plainStubReq, gridBase) : null;
        };

        if (mode === 'manual') {
          lcardsLog.debug(`[RouterCore] Using manual routing for '${req.id}' with ${req.waypoints?.length || 0} waypoints`);
          result = this._computeManual(req);
        } else if (mode === 'direct') {
          result = this._computeDirect(req);
        } else if (mode === 'angled') {
          // The side stubs come from _applyCardinalStubs (prefix/suffix,
          // spliced back on below); between them, one straight run.
          result = this._computeDirect(stubReq, 'angled');
        } else if (usesCorridorRouting) {
          if (hasForceChannels) {
            // Force channels are mandatory — always use the full merged
            // chain regardless of cost (corridorOptions' per-trunk
            // alternatives only ever apply to optional prefer/discovered
            // trunks; hasForceChannels guarantees `corridors` itself is
            // non-empty, so _computeCorridorRouted should never return null
            // here, but the null-check keeps this branch safe either way).
            const chained = this._computeCorridorRouted(stubReq, mode === 'smart', corridors, req.a, req.b);
            lcardsLog.debug(`[RouterCore] Using corridor-forced routing for '${req.id}' (mandatory)`);
            result = chained;
          } else {
            // Prefer-channel/trunk-only: every corridor OPTION (the full
            // merged chain, plus — when 2+ fresh trunks exist — each on its
            // own; see corridorOptions above) and the plain, uncorridored
            // route are all optional candidates — only worth it if actually
            // bundling costs less overall. Compared on an EFFECTIVE cost —
            // each candidate's own reported meta.cost (distance+bends+
            // channelDelta) plus _segmentCrossingPenalty(pts) — not
            // meta.cost alone: a corridor "ride this trunk" leg's endpoints
            // are fixed by the trunk itself, so a genuine crossing with
            // another line's own path is often unavoidable for that
            // candidate's shape, yet was never reflected in meta.cost at
            // all. Confirmed as a real bug: a solo-trunk candidate with two
            // real crossings beat a same-length alternative with only one,
            // purely because crossings weren't part of either compared
            // cost. meta.cost itself is left unmodified on the returned
            // result — this penalty is a comparison-time tiebreaker, not a
            // claim about the chosen route's own reported cost.
            const plain = computePlain();
            const effectiveCost = (candidate) => candidate.meta.cost + this._segmentCrossingPenalty(candidate.pts, req.id);
            let best = plain;
            let bestCost = plain ? effectiveCost(plain) : Infinity;
            let bestLabel = plain ? 'plain' : null;
            for (const opt of corridorOptions) {
              const candidate = this._computeCorridorRouted(stubReq, mode === 'smart', opt, req.a, req.b);
              if (!candidate) continue;
              const cost = effectiveCost(candidate);
              if (!best || cost <= bestCost) {
                best = candidate;
                bestCost = cost;
                bestLabel = opt.map(c => c.id).join('+');
              }
            }
            lcardsLog.debug(`[RouterCore] Route '${req.id}': chose '${bestLabel ?? 'none'}' (effective cost=${Number.isFinite(bestCost) ? bestCost.toFixed(1) : 'n/a'}) among ${corridorOptions.length} corridor option(s) + plain`);
            result = best;
          }
        } else if (mode === 'grid' || mode === 'smart') {
          result = computePlain();
        }
      } catch (e) {
        lcardsLog.warn('[MSD v1] smart/grid router error; fallback to manhattan', e);
      }
      if (lcardsLog.enabled('debug')) lcardsLog.debug(`[RouterCore] Line '${req.id}': inner result.pts (pre-splice) = ${JSON.stringify(result?.pts)}`);
      if (!result) {
        result = this._computeManhattan(req);
      } else if (prefix.length || suffix.length) {
        let pts = [...prefix, ...result.pts, ...suffix];
        // A fixed cardinal stub's own landing point (result.pts[0] when
        // prefix is set, or result.pts[last] when suffix is set) is purely
        // an internal device (see _applyCardinalStubs) — unlike a
        // channel_axis-forced crossing point (which only ever occurs
        // INSIDE _computeCorridorRouted's own leg composition, never at
        // this outermost splice), nothing downstream depends on it
        // surviving. When the stub overshoots past where the route
        // actually needs to go next (e.g. a discovered trunk's own
        // lane-offset entry sits BEHIND the stub's fixed reach), the
        // spliced result reverses direction right at that landing point.
        // Confirmed as a real, unfixable-at-the-leg-level bug: the
        // correction leg's own pathfinding is already locally correct —
        // there's no better shape for a short, obstacle-free step
        // backward — so this can only be resolved here, at the splice
        // boundary, by dropping the redundant landing point and
        // connecting the true anchor/attach point directly to wherever
        // the route actually continues.
        // Only collapse when the resulting DIRECT segment (skipping the
        // landing point entirely) doesn't cut through an obstacle — the
        // landing point being non-load-bearing for direction doesn't mean
        // the detour around it was pointless: the stub's own path via that
        // point may have been the only reason an obstacle got avoided in
        // the first place. Confirmed as a real bug the naive unconditional
        // version caused: collapsing a reversal produced a straight line
        // directly through a control's own obstacle box, trading a visible
        // "turnaround" for something worse.
        const collapseReversal = (a, b, c) => {
          const sameX = a[0] === b[0] && b[0] === c[0];
          const sameY = a[1] === b[1] && b[1] === c[1];
          if (!sameX && !sameY) return false;
          const d1 = sameX ? (b[1] - a[1]) : (b[0] - a[0]);
          const d2 = sameX ? (c[1] - b[1]) : (c[0] - b[0]);
          if (d1 === 0 || d2 === 0 || Math.sign(d1) === Math.sign(d2)) return false;
          return !this._segmentCrossesObstacle(a, c);
        };
        if (prefix.length === 1 && pts.length >= 3 && collapseReversal(pts[0], pts[1], pts[2])) {
          pts = [pts[0], ...pts.slice(2)];
        }
        if (suffix.length === 1 && pts.length >= 3 && collapseReversal(pts[pts.length - 3], pts[pts.length - 2], pts[pts.length - 1])) {
          pts = [...pts.slice(0, pts.length - 2), pts[pts.length - 1]];
        }
        // Reported segments/bends reflect REAL corners, not raw point
        // count — the splice above just prepended/appended the stub's own
        // fixed prefix/suffix point(s), which routinely continue in the
        // exact same direction the searched path already had (whenever a
        // line's own natural heading matches its cardinal departure/
        // arrival side), producing a collinear "phantom" interior point
        // that was never a visible corner. Confirmed as a real, reported
        // discrepancy: a route visually showing 4 bends reported 5, purely
        // from its own stub's landing point happening to sit exactly on
        // the route's own continuing line. See _costComposite's own
        // matching fix (used for the internal candidate-cost DECISION,
        // upstream of this splice, and unaffected by it) for the sibling
        // half of the same bug — different call sites reached from
        // different points in the pipeline.
        const compactedLength = this._compactPolyline(pts).length;
        result = {
          ...result,
          pts,
          d: this._polylineToPath(pts),
          meta: { ...result.meta, segments: Math.max(0, compactedLength - 1), bends: Math.max(0, compactedLength - 2) }
        };
      }
      if (lcardsLog.enabled('debug')) lcardsLog.debug(`[RouterCore] Line '${req.id}': final pts (post-splice) = ${JSON.stringify(result?.pts)}`);

      if (result && req.cornerStyle === 'round' && req.cornerRadius > 0) {
        const arcApplied = this._applyCornerRounding(result, req.cornerRadius, req.id, req.width, result.perCornerRadius || null);
        if (arcApplied) result = arcApplied;
      } else if (result && req.cornerStyle === 'bevel' && req.cornerRadius > 0) {
        const bevelApplied = this._applyCornerBeveling(result, req.cornerRadius, req.cornerAngle, req.id, result.perCornerRadius || null);
        if (bevelApplied) result = bevelApplied;
      }
      // Trunk registration must happen here: after corner-rounding/beveling
      // (confirmed neither touches pts, only d) and before smoothing
      // (confirmed it DOES replace pts with curved points — registering
      // after smoothing would poison the trunk registry with non-axis-
      // aligned "segments"). Only runs on the cache-miss path reached here
      // (a cache hit returns early above), so nothing about this line
      // changing means nothing about its trunk registrations should either.
      // No purge-then-re-register: _registerLineSegments diffs BOTH
      // registries in place (update matching entries, then drop only
      // genuinely stale ones), so an identical recompute is a strict
      // version no-op — see its own comment for why that discipline is
      // load-bearing for discovery-loop convergence.
      let joinedForeignTrunk = false;
      if (result) {
        joinedForeignTrunk = this._registerLineSegments(req.id, result.pts, req.a, req.b, req.width, result.cornerRadii || null, result.meta?.chainSides || null);
      }
      // Apply smoothing AFTER corner arcs (arcs preserved, path rebuilt as polyline if smoothing > 0)
      if (result && req.smoothingMode !== 'none' && req.smoothingIterations > 0) {
        const smoothApplied = this._applySmoothing(result, req);
        if (smoothApplied) result = smoothApplied;
      }
      // Debug-only introspection (window.lcards.debug.msd.routing.inspect):
      // the mandatory cardinal stub length and resolved grid_resolution
      // aren't otherwise visible anywhere, and both directly shape a
      // route's geometry (a large auto-floored stub can force a line well
      // past where it would otherwise need to go — see project history for
      // a live example). Recomputed here rather than threaded through every
      // internal call site: cheap, pure functions of req/stubReq already in
      // scope, and this is the one point every routing mode's result passes
      // through before being cached.
      if (result) {
        result = {
          ...result,
          meta: {
            ...result.meta,
            debug: {
              stubLength: cardinalStubLengthFor(stubReq, this._resolvedGridResolution()),
              gridResolution: this._resolvedGridResolution(),
              cornerRadiusMode: req.cornerRadiusMode,
              cornerRadius: req.cornerRadius
            }
          }
        };
      }

      // Re-derive the storage key rather than reusing the lookup key from
      // the top of this function: registration above may just have bumped
      // _registryVersion, and the entry must be stored under the key a
      // FUTURE identical request will actually compute (i.e. reflecting
      // this call's own registration side effect), or every repeat of this
      // exact request would perpetually miss and re-register, never
      // reaching a stable cache hit.
      //
      // Skipped entirely when this call just made this line a NEW member of
      // a trunk it doesn't own (joinedForeignTrunk) — that new membership is
      // exactly what makes _discoverTrunkCandidates' membership bypass
      // offer that trunk as a routing candidate, but only on a FUTURE call.
      // Storing this call's result under the post-registration key would
      // make the very next identical request look like an already-stable
      // cache hit forever, silently hiding the newly-eligible trunk from
      // ever being reconsidered (confirmed: without this, a line that
      // coincidentally overlaps another line's trunk registers as a member
      // with zero effect on its own geometry, permanently).
      if (!joinedForeignTrunk) {
        const storeKey = this._cacheKey(req);
        this._cache.set(storeKey, result);
        this._cacheOrder.push(storeKey);
        if (this._cacheOrder.length > this._maxCache) {
          const oldest = this._cacheOrder.shift();
          if (oldest) this._cache.delete(oldest);
        }
      }
      return { ...result, meta: { ...result.meta, cache_hit: false } };
  }

  /**
   * Manual routing through explicit waypoints
   * Creates a polyline path through user-specified coordinates
   * @param {object} req - Route request with waypoints array
   * @returns {object} Route result with manual path
   * @private
   */
  _computeManual(req) {
    const [x1, y1] = req.a;
    const [x2, y2] = req.b;
    const waypoints = req.waypoints || [];

    // Build path: start → waypoints → end. Radius travels WITH its point
    // (not re-derived by index afterward) because a waypoint can be
    // silently dropped (malformed array, unresolvable anchor) or deduped
    // against a coordinate-identical neighbor below — an index-based
    // mapping to req.waypoints would silently misalign the moment either
    // happens.
    const entries = [{ pt: [x1, y1], radius: /** @type {any} */ (null) }];

    // Add all waypoints (support both coordinate arrays and named anchors)
    for (const wp of waypoints) {
      if (Array.isArray(wp) && wp.length >= 2) {
        // Coordinate waypoint: [x, y] or [x, y, radius] (radius overrides
        // this corner's rounding/beveling size; omitted = inherit the
        // line's corner_radius)
        const radius = wp.length >= 3 && Number.isFinite(Number(wp[2])) ? Number(wp[2]) : null;
        entries.push({ pt: [Number(wp[0]), Number(wp[1])], radius });
      } else if (typeof wp === 'string' && this.anchors[wp]) {
        // Named anchor waypoint: "anchor_name"
        const anchorPos = this.anchors[wp];
        if (Array.isArray(anchorPos) && anchorPos.length >= 2) {
          entries.push({ pt: [Number(anchorPos[0]), Number(anchorPos[1])], radius: null });
        }
      }
    }

    // Add endpoint
    entries.push({ pt: [x2, y2], radius: null });

    // Remove duplicate consecutive points — a later duplicate's own radius
    // (if any) is preserved onto the surviving point rather than lost.
    const cleaned = [entries[0]];
    for (let i = 1; i < entries.length; i++) {
      const last = cleaned[cleaned.length - 1];
      if (entries[i].pt[0] !== last.pt[0] || entries[i].pt[1] !== last.pt[1]) {
        cleaned.push(entries[i]);
      } else if (last.radius == null && entries[i].radius != null) {
        last.radius = entries[i].radius;
      }
    }

    const pts = cleaned.map(e => e.pt);
    // One entry per INTERIOR point, 1:1 with _estimateCornerRadii's own
    // cornerRadii indexing (cornerRadii[k] ↔ pts[k+1]); null = inherit the
    // line's global corner_radius/bevel size.
    const perCornerRadius = cleaned.slice(1, -1).map(e => e.radius);
    const d = this._polylineToPath(pts);

    return {
      d,
      pts,
      perCornerRadius,
      meta: {
        strategy: 'manual',
        cost: this._costSimple(pts),
        segments: pts.length - 1,
        bends: Math.max(0, pts.length - 2),
        waypoints: waypoints.length,
        editable: true
      }
    };
  }

  /**
   * grid_resolution's default when the config leaves it unset — scaled off
   * the viewBox's own shorter dimension rather than a single flat number.
   * A fixed default is only ever "right" by coincidence: it depends on how
   * large the author's own view_box happens to be, which varies a lot
   * across real MSDs (a few hundred units for a compact panel, thousands
   * for a full ship blueprint). Targeting a roughly constant CELL COUNT
   * across the shorter axis instead keeps routing granularity relative to
   * the diagram's own scale, so a small MSD isn't stuck with a grid too
   * coarse to route around a single control, and a huge one doesn't pay
   * for needlessly fine A* search. Clamped to [16, 64] — 64 is today's old
   * flat default (a ceiling, not a target: large viewBoxes behave exactly
   * as before), 16 is a floor fine enough to be useful without users
   * accidentally landing in genuinely slow territory just by picking a
   * small view_box. Explicit `grid_resolution` in config always overrides
   * this — this only ever runs when it's unset.
   * @returns {number}
   */
  _defaultGridResolution() {
    const vb = this.viewBox || [0, 0, 400, 200];
    const shortSide = Math.min(vb[2], vb[3]);
    const targetCellsAcross = 12;
    return Math.min(64, Math.max(16, shortSide / targetCellsAcross));
  }

  /**
   * The grid_resolution actually in effect for this router right now —
   * explicit config if set, else the scalable default — mirroring
   * _computeGrid's own `baseRes = Number(this.config.grid_resolution ||
   * this._defaultGridResolution())` exactly, including its own coercion
   * (values <= 4 silently floor to 32; _computeGrid's own comment covers
   * why). Recomputed fresh on every call rather than cached: viewBox (and
   * therefore the scalable default) can change live via setViewBox(), and
   * config could in principle too — this must never go stale the way a
   * cached value could. Used by cardinalStubLengthFor's 'auto'-mode floor
   * to keep the mandatory cardinal stub at least one grid cell long,
   * regardless of how large grid_resolution's own default grows for a big
   * viewBox.
   * @returns {number}
   */
  _resolvedGridResolution() {
    const baseRes = Number(this.config.grid_resolution || this._defaultGridResolution());
    return baseRes > 4 ? baseRes : 32;
  }

  /**
   * Public wrapper for debug/introspection callers (e.g. the Studio
   * editor's own routing-grid overlay) that have no business reaching
   * into an underscore-prefixed "private" method directly — mirrors
   * trunks()'s own role for _trunks. Same value _computeGrid's own search
   * actually uses; see _resolvedGridResolution's own docblock.
   * @returns {number}
   */
  resolvedGridResolution() {
    return this._resolvedGridResolution();
  }

  _computeGrid(req, flags={}) {
    const vb = this.viewBox || [0,0,400,200];
    const originX = vb[0];
    const originY = vb[1];
    const width = vb[2];
    const height = vb[3];
    const res = this._resolvedGridResolution();
    const cols = Math.max(2, Math.ceil(width / res));
    const rows = Math.max(2, Math.ceil(height / res));
    const clearance = Math.max(0, req.clearance || this.config.clearance || 0);

    // Cache key includes the full viewBox (origin + size), not just
    // resolution/obstacles/clearance — without this, panning or resizing the
    // viewBox with an unchanged resolution/obstacle-version/clearance would
    // silently reuse a grid built for the previous origin/dimensions.
    const gridKey = `${res}|${this._obsVersion}|${clearance}|${originX},${originY},${width},${height}`;
    let occ = this._gridCache.get(gridKey);
    if (!occ) {
      occ = this._buildOccupancy(cols, rows, res, clearance, originX, originY);
      this._gridCache.set(gridKey, occ);
    }

    // Per-cell prefer/avoid channel cost bias — separate cache from
    // occupancy (see _channelCostCache's constructor comment): keyed on this
    // line's own referenced channel subset, not just resolution/viewBox,
    // since bias is opt-in per line rather than global like obstacles.
    const chanKey = this._channelCostKey(req.channels);
    const chanCostKey = `${chanKey}|${res}|${originX},${originY},${width},${height}`;
    let chanCost = this._channelCostCache.get(chanCostKey);
    if (!chanCost) {
      chanCost = this._buildChannelCostGrid(cols, rows, res, originX, originY, req.channels);
      this._channelCostCache.set(chanCostKey, chanCost);
    }

    // Per-cell crossing-avoidance penalty — see _buildCrossingCostGrid.
    // Keyed on this line's own id (self-exclusion), any corridor-leg
    // exemption list (see _computeCorridorRouted's legBase), and
    // _registryVersion (not _obsVersion — registry churn is unrelated to
    // obstacle changes).
    const exemptChanIds = req._crossingExemptChanIds || [];
    const crossCostKey = `${req.id}|E:${exemptChanIds.join(',')}|${res}|${originX},${originY},${width},${height}|${this._registryVersion}`;
    let crossCost = this._crossingCostCache.get(crossCostKey);
    if (!crossCost) {
      crossCost = this._buildCrossingCostGrid(cols, rows, res, originX, originY, req.id, exemptChanIds);
      this._crossingCostCache.set(crossCostKey, crossCost);
    }

    // World coordinates are relative to the viewBox's own origin (vb[0]/vb[1]),
    // which is not always [0,0] — a custom view_box can legitimately pan into
    // negative minX/minY. Without subtracting/adding the origin here, any
    // sufficiently negative world coordinate would clamp to grid cell 0
    // regardless of its true position.
    const w2c = (x)=>Math.min(cols-1, Math.max(0, Math.round((x - originX) / res)));
    const h2c = (y)=>Math.min(rows-1, Math.max(0, Math.round((y - originY) / res)));
    const c2x = (c)=> c * res + originX;
    const c2y = (r)=> r * res + originY;

    const start = { c: w2c(req.a[0]), r: h2c(req.a[1]) };
    const goal  = { c: w2c(req.b[0]), r: h2c(req.b[1]) };

    // A* (4-direction) with turn penalty
    const open = new MinHeap();
    const key = (c,r)=>`${c},${r}`;
    const gScore = new Map();
    const came = new Map();
    const direction = new Map(); // Track direction to each cell
    // Plain Manhattan-distance heuristic assumes a minimum step cost of 1 —
    // admissible (never overestimates true remaining cost) as long as every
    // real step costs >= 1. A 'prefer' channel discount (_buildChannelCostGrid)
    // can drop a step's cost as low as MIN_STEP_COST, which breaks that
    // assumption: the heuristic can then OVERESTIMATE the true cost of a
    // discounted route, causing A* to pop the goal via a costlier
    // undiscounted path before ever fully exploring the genuinely cheaper
    // discounted one — a real optimality violation, confirmed empirically
    // (a route through a wide, closely-adjacent prefer channel that should
    // undercut the direct path was not found without this). Fall back to
    // h=0 (uniform-cost/Dijkstra, always admissible) whenever this request
    // references any 'prefer'-mode channel; grids here are small enough
    // (bounded by maxIterations below) that the performance cost is
    // negligible. 'avoid'-only or no-channel requests keep the informed
    // heuristic — positive-only deltas only ever make costs higher, so
    // admissibility is unaffected and the search stays fast.
    const hasPreferChannel = req.channels?.some(id =>
      this._channels.some(c => c.id === id && c.mode === 'prefer'));
    const h = hasPreferChannel
      ? () => 0
      : (c,r)=> Math.abs(c-goal.c)+Math.abs(r-goal.r);

    // Get turn penalty from config (default: 2)
    const turnPenalty = Number(this.config.turn_penalty ?? 2);
    // Penalty applied when a move disagrees with the configured route_hint
    // (first segment) / route_hint_last (final segment). req.modeHint is
    // always populated (explicit config, attach_side-derived, or geometry
    // fallback — see buildRouteRequest()) but was previously never consulted
    // here, so grid/smart routes ignored route_hint entirely. A penalty
    // (rather than a hard constraint) still lets A* route around a real
    // obstacle sitting in the hinted direction.
    const hintPenalty = Number(this.config.route_hint_penalty ?? 6);

    gScore.set(key(start.c,start.r),0);
    open.push({ c:start.c, r:start.r, f:h(start.c,start.r) });

    // _buildOccupancy rasterizes an obstacle's own boundary cell too — the
    // exact cell its own attach point sits on. The start cell already never
    // hits this check (pushed onto the open set directly, above); the goal
    // cell did, though, so a route between two obstacle-flagged overlays
    // could never step into its own goal, silently falling back to
    // _computeManhattan (see computePath). Exempting both explicitly here
    // only affects the single start/goal cell each route touches — it
    // doesn't weaken avoidance of any other obstacle along the path.
    const blocked = (c,r) => {
      if ((c === start.c && r === start.r) || (c === goal.c && r === goal.r)) return false;
      return occ[r] && occ[r][c] === 1;
    };

    const maxIterations = cols*rows * 4; // guard
    let iterations = 0;
    let found = false;

    while(!open.isEmpty() && iterations++ < maxIterations) {
      const cur = open.pop();
      if (cur.c === goal.c && cur.r === goal.r) {
        // A same-cell collapse — start and goal snap to the same grid
        // cell — short-circuits here, on the very first pop, BEFORE the
        // neighbor-expansion loop below ever runs. That loop is where
        // EVERY directional-hint check lives (the anchor_side/anchor_stub
        // reversal-block, the channel_axis hard axis-lock) — so any leg
        // whose endpoints are closer than ~1 grid cell apart skipped every
        // hint check entirely, regardless of source. Confirmed via
        // execution: a corridor-approach leg's raw endpoints collapsed to
        // the same cell at a real grid_resolution, and the exact reversal
        // it represented rendered completely unvalidated. Re-check the
        // RAW, un-snapped req.a->req.b displacement against whichever hard
        // hints actually apply — same predicates the neighbor loop uses
        // below, just evaluated once against the real coordinates instead
        // of a single grid step. 'anchor_stub'/'attach_stub' are included
        // here (not just 'anchor_side'/'attach_side'): the neighbor loop
        // hard-blocks both identically (a soft cost-penalty version of
        // 'anchor_stub' was tried and reverted — see that branch's own
        // comment), so exempting them here would leave the same-cell path
        // inconsistent with the multi-step path for the exact leg this fix
        // targets. Only 'geometry'/no hint are truly unchecked, preserving
        // today's collapse-acceptance behavior for genuinely unconstrained
        // legs.
        if (cur.c === start.c && cur.r === start.r) {
          const dxRaw = req.b[0] - req.a[0];
          const dyRaw = req.b[1] - req.a[1];
          let hintViolated = false;
          if (req._hintSourceFirst === 'anchor_side' || req._hintSourceFirst === 'anchor_stub') {
            const dir = CARDINAL_DIR[req.anchorSide];
            if (dir) {
              const axisIsX = dir[0] !== 0;
              const rawDelta = axisIsX ? dxRaw : dyRaw;
              if (rawDelta !== 0 && Math.sign(rawDelta) === -(axisIsX ? dir[0] : dir[1])) hintViolated = true;
            }
          } else if (req._hintSourceFirst === 'channel_axis' && (req._channelAxisHorizontalFirst ? dxRaw : dyRaw) !== 0) {
            // Only enforced when the REQUIRED axis itself has real raw
            // distance to cover — mirrors the neighbor loop's own
            // degenerate-axis relief (see its comment): this hint can
            // describe a channel other than the one this exact leg
            // crosses, and when that axis is already zero for this leg,
            // "violating" it would only ever mean rejecting a collapse
            // that has nowhere better to go anyway.
            const isHorizontalDominant = Math.abs(dxRaw) >= Math.abs(dyRaw);
            if (isHorizontalDominant !== req._channelAxisHorizontalFirst) hintViolated = true;
          }
          if (!hintViolated && (req._hintSourceLast === 'attach_side' || req._hintSourceLast === 'attach_stub')) {
            const dir = CARDINAL_DIR[req.attachSide];
            if (dir) {
              const axisIsX = dir[0] !== 0;
              const rawDelta = axisIsX ? dxRaw : dyRaw;
              if (rawDelta !== 0 && Math.sign(rawDelta) === (axisIsX ? dir[0] : dir[1])) hintViolated = true;
            }
          } else if (!hintViolated && req._hintSourceLast === 'channel_axis' && (req._channelAxisHorizontalLast ? dxRaw : dyRaw) !== 0) {
            const isHorizontalDominant = Math.abs(dxRaw) >= Math.abs(dyRaw);
            if (isHorizontalDominant !== req._channelAxisHorizontalLast) hintViolated = true;
          }
          if (hintViolated) break; // found stays false -> null, caller falls back
        }
        found = true;
        break;
      }
      const gCur = gScore.get(key(cur.c,cur.r));
      const curDir = direction.get(key(cur.c,cur.r)); // Previous direction

      for (const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nc = cur.c+dc, nr = cur.r+dr;
        if (nc<0||nr<0||nc>=cols||nr>=rows) continue;
        if (blocked(nc,nr)) continue;

        const nk = key(nc,nr);
        const newDir = `${dc},${dr}`;
        const isHorizontalMove = dr === 0;

        // Add turn penalty if direction changed (but not on first move)
        const isDirectionChange = curDir && curDir !== newDir;
        // Prefer/avoid channel bias on the destination cell being entered —
        // consistent with blocked(nc,nr) above already gating on the
        // destination cell. Floored so a full-weight 'prefer' discount can
        // never drive a step's cost to zero/negative (see MIN_STEP_COST).
        // 'prefer' only rewards a move along the channel's own configured
        // direction (horizOnly/vertOnly); 'avoid' (anyDir) applies regardless.
        const chanDelta = (chanCost.anyDir[nr]?.[nc] || 0) +
          (isHorizontalMove ? (chanCost.horizOnly[nr]?.[nc] || 0) : (chanCost.vertOnly[nr]?.[nc] || 0));
        // Crossing-avoidance penalty — a move that is horizontal crosses a
        // VERTICAL registered segment (and vice versa); disjoint from
        // chanDelta's horizOnly/vertOnly reward tables by construction (see
        // _buildCrossingCostGrid), so parallel bundling through a trunk's
        // cell is never also penalized here. Always >= 0, so it never
        // threatens h()'s admissibility the way a 'prefer' discount does —
        // no h=0 fallback needed for this term.
        //
        // Unlike chanDelta (checked at the destination cell only), a
        // registered segment is geometrically zero-height/width — it marks
        // exactly ONE row (for a horizontal segment) or column (vertical),
        // never a span. A vertical move can arrive AT that row (destination
        // = the marked row) or depart FROM it (source = the marked row,
        // destination is the next row over) depending purely on which
        // direction the path happens to approach from — checking only the
        // destination cell would silently miss the "departing" case (a
        // move whose destination is the row just past the wall never sees
        // the wall's own marked row at all). Checking both the source and
        // destination cell/row catches the crossing regardless of approach
        // direction, without double-counting a single wall (a move's
        // source and destination row/column are always distinct for a real
        // move, so only one of the two terms can be nonzero for any one
        // wall — summing just covers "whichever side it's marked on").
        const crossDelta = isHorizontalMove
          ? (crossCost.horiz[nr]?.[cur.c] || 0) + (crossCost.horiz[nr]?.[nc] || 0)
          : (crossCost.vert[cur.r]?.[nc] || 0) + (crossCost.vert[nr]?.[nc] || 0);
        let moveCost = Math.max(MIN_STEP_COST, 1 + chanDelta + crossDelta) + (isDirectionChange ? turnPenalty : 0);

        // Bias the very first move away from the start anchor toward
        // route_hint: 'xy' wants a horizontal first move, 'yx' vertical
        // (same convention as _computeManhattan's firstMode).
        if (!curDir && req.modeHint) {
          if (req._hintSourceFirst === 'anchor_side') {
            // Not a full direction requirement — computePath's stub-splice
            // (_applyCardinalStubs) already guarantees the correct departure
            // side externally via a fixed lead-out segment, so forcing a
            // specific axis here too is redundant and can force an
            // unnecessary extra step (e.g. anchor_side:left + a target
            // straight below: the stub already went left, this pathfinder
            // just needs to go down immediately). Only block the one
            // direction that's a true reversal of the stub's own departure
            // — arriving back at the exact point the stub just left,
            // wasting its reach — which is the mirror of the last-move
            // block below. Perpendicular or continuing-forward moves are
            // both fine and left unbiased.
            //
            // EXCEPT when the goal requires ZERO travel on the CROSS axis
            // (perpendicular to anchorSide's own direction) — the mirror
            // image of channel_axis's degenerate-axis relief below: there,
            // the REQUIRED axis had no distance to cover; here, ALL the
            // distance is on the very axis this block restricts, and the
            // cross axis offers no alternative progress at all. Blocking
            // the one direct direction then forces an artificial detour
            // (step off-axis, travel, step back) that adds bends for no
            // obstacle-avoidance reason — and confirmed as a real bug: the
            // detour's own last move (returning to the goal's cross-axis
            // coordinate) can land in either direction with equal cost, so
            // A* picks arbitrarily, and about half the time that choice
            // then reverses against whatever leg comes immediately after
            // this one, at a splice point (the goal itself) that's
            // genuinely mandatory and can't be collapsed away afterward.
            const anchorSideDir = CARDINAL_DIR[req.anchorSide];
            if (anchorSideDir) {
              const crossIsY = anchorSideDir[0] !== 0;
              const crossDegenerate = crossIsY ? (req.a[1] === req.b[1]) : (req.a[0] === req.b[0]);
              if (!crossDegenerate && dc === -anchorSideDir[0] && dr === -anchorSideDir[1]) continue;
            }
          } else if (req._hintSourceFirst === 'anchor_stub') {
            // Same exact-reversal shape (and same degenerate-cross-axis
            // relief) as the 'anchor_side' branch above, and — despite this
            // leg's start being a resolved stub/cursor, not the raw anchor
            // (see _computeCorridorRouted's k===0 hint downgrade) — still a
            // HARD block here, not a cost penalty. A soft penalty was tried
            // and reverted: `route_hint_penalty` (default 6, a small flat
            // one-time cost) is easily outweighed by even a modest
            // detour-cost difference elsewhere in the grid, so A* started
            // choosing small, GENUINELY UNNECESSARY backtracks whenever
            // grid quantization happened to make one look marginally
            // cheaper (confirmed: introduced NEW reversals at resolutions
            // that had none before). The real fix for "a reversal really is
            // the only option" lives entirely in _computeManhattan's
            // degenerate-and-soft bailout (see anchorHard/attachHard
            // there) — that fallback only activates when _computeGrid
            // legitimately returns null, exactly the hard-block outcome
            // this branch produces, so keeping this hard costs nothing: the
            // genuinely-necessary case is still handled, just one level
            // down, and A* itself never explores a needless reversal it
            // shouldn't have.
            const anchorSideDir = CARDINAL_DIR[req.anchorSide];
            if (anchorSideDir) {
              const crossIsY = anchorSideDir[0] !== 0;
              const crossDegenerate = crossIsY ? (req.a[1] === req.b[1]) : (req.a[0] === req.b[0]);
              if (!crossDegenerate && dc === -anchorSideDir[0] && dr === -anchorSideDir[1]) continue;
            }
          } else if (req._hintSourceFirst === 'channel_axis') {
            // Force-channel leg boundary: this leg's very first move must
            // cross exactly along the channel's flow axis (unlike the
            // anchor_side reversal-only block above, ANY off-axis first move
            // is wrong here — a channel is entered horizontally or it isn't
            // a horizontal crossing at all). Plain boolean, not the
            // 'xy'/'yx' string convention, to avoid its first-vs-last sign
            // inversion (see _channelAxisHorizontalFirst/Last on the request).
            //
            // EXCEPT when this leg's own raw endpoints already share that
            // exact axis's coordinate (zero available distance to cover on
            // it). This hint can describe a DIFFERENT channel than the one
            // this leg itself crosses — see _pushBundledApproachLegs's
            // unsplit-fallback branch: firstHint there carries the
            // PREVIOUS channel's own flow axis, as a "continue smoothly out
            // of that corridor" preference, not a claim that THIS leg
            // crosses it too. When the axis is degenerate for this leg,
            // hard-blocking every move except one that covers zero real
            // distance leaves no legal non-detour choice, forcing a
            // synthetic out-and-back zigzag purely to satisfy an
            // unsatisfiable preference. Confirmed as a real bug via a
            // higher-line-count stress scenario: a leg whose fixed
            // start/end shared an x-coordinate (a straight vertical
            // correction) was forced to jog sideways and back for no
            // geometric reason.
            const axisFlow = req._channelAxisHorizontalFirst ? 0 : 1;
            if (req.a[axisFlow] !== req.b[axisFlow]) {
              if (isHorizontalMove !== req._channelAxisHorizontalFirst) continue;
              // Axis alone isn't the full requirement when a specific
              // continuationDir is ALSO known (see _computeCorridorRouted's
              // own firstHint/departHint — a 'channel_axis' hint can carry
              // one even in this non-degenerate case, whenever the
              // corridor's own flow direction is already known): an
              // axis-only block lets the search depart in EITHER direction
              // along that axis, including the exact reverse of the
              // corridor's real flow — mirror the degenerate branch's own
              // reversal-only block (`-dir`) immediately below, not a full
              // direction lock, matching this whole file's established
              // "block only the exact reversal, never the full axis"
              // convention for continuation-sourced hints. Confirmed as a
              // real, live bug on the last-move side (see that branch's own
              // comment): the channel's own per-cell prefer-bias reward (a
              // line referencing the channel gets a discount for any
              // horizontal move inside its bounds, on every leg, not just
              // the designated crossing leg) made overshooting past the
              // entry coordinate, then arriving backward against the flow,
              // look cheaper than a direct approach.
              if (req._continuationDirFirst) {
                const dir = req._continuationHorizontalFirst ? [req._continuationDirFirst, 0] : [0, req._continuationDirFirst];
                if (dc === -dir[0] && dr === -dir[1]) continue;
              }
            } else if (req._continuationDirFirst) {
              // Mirrors the last-move fallback (see _computeCorridorRouted's
              // entryHint comment): the axis-lock just relieved itself
              // (degenerate axis), so fall back to a narrower "don't
              // reverse a known continuation" check instead of leaving
              // zero constraint at all. Here the known direction is the
              // PREVIOUS channel's own flow direction — don't let the
              // departure's first move immediately backtrack into the
              // corridor just left. Re-confirmed as a real, reported bug
              // a SECOND time: a 3-hop trunk chain's middle departure leg
              // overshot past the previous leg's own arrival x-coordinate
              // (a genuine same-axis reversal, not just a kink) once an
              // unrelated crossing-cost fix stopped accidentally
              // discouraging that exact shape as a side effect.
              const dir = req._continuationHorizontalFirst ? [req._continuationDirFirst, 0] : [0, req._continuationDirFirst];
              if (dc === -dir[0] && dr === -dir[1]) continue;
            }
          } else if (req._hintSourceFirst === 'continuation') {
            // Same shape as the last-move 'continuation' branch below,
            // mirrored for departure: hard block on ONLY the exact
            // reversal of a known direction, never the full axis.
            const dir = req._continuationHorizontalFirst ? [req._continuationDirFirst, 0] : [0, req._continuationDirFirst];
            if (dc === -dir[0] && dr === -dir[1]) continue;
          } else {
            const wantsHorizontalFirst = req.modeHint === 'xy';
            if (wantsHorizontalFirst !== isHorizontalMove) moveCost += hintPenalty;
          }
        }
        // Bias the final move into the goal toward route_hint_last: 'xy'
        // means the last segment is vertical, 'yx' horizontal (see
        // _computeManhattan's lastMode comment for the same convention).
        if (nc === goal.c && nr === goal.r && req.modeHintLast) {
          if (req._hintSourceLast === 'attach_side') {
            // Hard block, but only the exact OPPOSITE of the fixed suffix
            // segment's own direction — that's the one approach that's a
            // true reversal (arrive still heading outward, then immediately
            // reverse inward for the fixed stub right where they meet, a
            // visible pinch). A perpendicular approach is just a normal
            // corner, not a reversal, and allowing it matters: blocking
            // every direction except one exact match forces the path to
            // detour by at least one full grid cell to line up with that
            // single allowed approach, even when a perpendicular or
            // near-immediate approach would already be correct (e.g. two
            // controls only slightly offset — the previous all-but-one-
            // direction block was forcing an entire extra grid cell of
            // travel just to satisfy it). CARDINAL_DIR[attachSide] is the
            // side's OUTWARD normal — arriving while still moving that way
            // is the only case that reverses for the fixed suffix segment,
            // which then travels the opposite (inward) way into the real
            // endpoint.
            //
            // Mirrors anchor_side's own degenerate-cross-axis relief (see
            // its comment): when the approach requires ZERO travel on the
            // cross axis (perpendicular to attachSide's own direction),
            // every bit of real distance is on the axis this block
            // restricts, and blocking the one direct arrival direction
            // forces an artificial detour with an arbitrary, potentially
            // reversal-prone last move instead.
            const sideDir = CARDINAL_DIR[req.attachSide];
            if (sideDir) {
              const crossIsY = sideDir[0] !== 0;
              const crossDegenerate = crossIsY ? (req.a[1] === req.b[1]) : (req.a[0] === req.b[0]);
              if (!crossDegenerate && sideDir[0] === dc && sideDir[1] === dr) continue;
            }
          } else if (req._hintSourceLast === 'attach_stub') {
            // Hard mirror of 'attach_side' above (including the same
            // degenerate-cross-axis relief) — see the 'anchor_stub' comment
            // on the first-move side for why this stays a hard block
            // otherwise (a soft cost penalty was tried and reverted: it let
            // A* choose genuinely unnecessary reversals whenever grid
            // quantization made one look marginally cheaper elsewhere).
            const sideDir = CARDINAL_DIR[req.attachSide];
            if (sideDir) {
              const crossIsY = sideDir[0] !== 0;
              const crossDegenerate = crossIsY ? (req.a[1] === req.b[1]) : (req.a[0] === req.b[0]);
              if (!crossDegenerate && sideDir[0] === dc && sideDir[1] === dr) continue;
            }
          } else if (req._hintSourceLast === 'channel_axis') {
            // Symmetric to the first-move case above: this leg's arrival
            // into the goal must cross exactly along the channel's flow
            // axis. Hard block (not a penalty) on any off-axis arrival —
            // except, mirroring the first-move degenerate-axis relief
            // above, when this leg's own raw endpoints already share that
            // axis's coordinate (zero available distance on it), where the
            // hard block would force the same kind of unsatisfiable,
            // synthetic zigzag right before arrival instead of on departure.
            const axisFlow = req._channelAxisHorizontalLast ? 0 : 1;
            if (req.a[axisFlow] !== req.b[axisFlow]) {
              if (isHorizontalMove !== req._channelAxisHorizontalLast) continue;
              // Axis alone isn't the full requirement when a specific
              // continuationDir is ALSO known (see _computeCorridorRouted's
              // own entryHint comment — a 'channel_axis' hint can carry one
              // even in this non-degenerate case, whenever the corridor's
              // own flow direction is already known, e.g. entering a
              // channel with more than one hop ahead of it): an axis-only
              // block lets the search arrive from EITHER direction along
              // that axis, including the exact reverse of the corridor's
              // real flow — mirror the degenerate branch's own
              // reversal-only block (`-dir`) immediately below, not a full
              // direction lock, matching this whole file's established
              // "block only the exact reversal, never the full axis"
              // convention for continuation-sourced hints.
              //
              // Confirmed as a real, live bug: a line chained through a
              // single 'prefer' channel (`route_channels`) notched sharply
              // right at the channel's own entry boundary — the approach
              // leg overshot PAST the entry x-coordinate and into the
              // channel's own bounds (rewarded by _buildChannelCostGrid's
              // per-cell discount, which applies to any leg carrying this
              // channel in req.channels, not just the leg designated as
              // the official crossing — a separate, broader architectural
              // characteristic this fix doesn't attempt to narrow), then
              // had to arrive at the entry point moving BACKWARD against
              // the channel's own flow to satisfy the (axis-only) hard
              // block, rendering a same-axis reversal.
              if (req._continuationDirLast) {
                const dir = req._continuationHorizontalLast ? [req._continuationDirLast, 0] : [0, req._continuationDirLast];
                if (dc === -dir[0] && dr === -dir[1]) continue;
              }
            } else if (req._continuationDirLast) {
              // The axis-lock just relieved itself (degenerate axis),
              // leaving zero constraint at all — fall back to the same
              // narrower "don't reverse a known continuation" check the
              // dedicated 'continuation' source uses below. See
              // _computeCorridorRouted's entryHint comment: this is
              // exactly the shape that produced a real, reported
              // reversal before this fallback existed.
              const dir = req._continuationHorizontalLast ? [req._continuationDirLast, 0] : [0, req._continuationDirLast];
              if (dc === -dir[0] && dr === -dir[1]) continue;
            }
          } else if (req._hintSourceLast === 'continuation') {
            // Hard block on ONLY the exact reversal of a KNOWN continuation
            // direction — the immediately-following leg's own flow
            // direction (see _computeCorridorRouted's own comment on
            // `continuationDir`), not a full-axis lock. Exactly the same
            // shape as the attach_side/attach_stub blocks above, just
            // sourced from a chained leg's own known direction instead of
            // a user-authored CARDINAL_DIR[attachSide]. A perpendicular
            // arrival is a normal corner and stays unconstrained.
            const dir = req._continuationHorizontalLast ? [req._continuationDirLast, 0] : [0, req._continuationDirLast];
            if (dc === -dir[0] && dr === -dir[1]) continue;
          } else {
            const wantsHorizontalLast = req.modeHintLast === 'yx';
            if (wantsHorizontalLast !== isHorizontalMove) moveCost += hintPenalty;
          }
        }

        const gNew = gCur + moveCost;

        if (gNew < (gScore.get(nk) ?? Infinity)) {
            gScore.set(nk,gNew);
            came.set(nk, [cur.c,cur.r]);
            direction.set(nk, newDir);
            const f = gNew + h(nc,nr);
            open.push({ c:nc, r:nr, f });
        }
      }
    }

    if (!found) {
      return null; // caller will fallback
    }

    // Reconstruct
    const pathCells = [];
    let cc = goal.c, cr = goal.r;
    while(true) {
      pathCells.push([cc,cr]);
      if (cc === start.c && cr === start.r) break;
      const prev = came.get(key(cc,cr));
      if (!prev) break;
      [cc,cr] = prev;
    }
    pathCells.reverse();

    // Compress straight runs into polyline world coords
    let pts = [];
    let lastDir = null;
    for (let i=0;i<pathCells.length;i++) {
      const [pc,pr] = pathCells[i];
      const wx = c2x(pc);
      const wy = c2y(pr);
      if (i===0) { pts.push([wx,wy]); continue; }
      const [pcPrev,prPrev] = pathCells[i-1];
      const dir = [pc-pcPrev, pr-prPrev].join(',');
      if (dir !== lastDir) {
        // new direction, keep previous cell as corner (if not already added)
        pts.push([wx,wy]);
        lastDir = dir;
      } else {
        // same direction – update last point to current (extend segment)
        pts[pts.length-1] = [wx,wy];
      }
    }
    // Guard: start and goal can legitimately collapse into the same grid cell
    // (always possible for close anchors; far more likely with any two
    // sufficiently negative world coordinates prior to the origin-aware w2c/h2c
    // above). When that happens `pts` has length 1, and without this guard the
    // two snap assignments below both target pts[0] — the second clobbering the
    // first, losing the start coordinate and rendering as a bare "M x,y" with no
    // "L" (an invisible line). Must run before origStart/origEnd are captured.
    // Captured before the guard duplicates pts[0] — used below to gate a
    // narrow fix specifically for this collapsed case, without touching
    // the normal (non-collapsed) reshape heuristics at all. See that
    // fix's own comment on the generic (non-hard-hint) first/last-segment
    // branches for the full bug writeup.
    const wasSameCellCollapse = pts.length < 2;
    if (wasSameCellCollapse) {
      pts = [pts[0], pts[0].slice()];
    }

    // Ensure final destination snapping
    const origStart = pts[0].slice();
    const origEnd = pts[pts.length-1].slice();
    pts[0] = [req.a[0], req.a[1]];
    pts[pts.length-1] = [req.b[0], req.b[1]];

    // Snapping the grid-rounded path back onto the exact anchor/attach
    // coordinates can leave the first/last segment diagonal. Direction is
    // decided by req.modeHint/modeHintLast (route_hint / route_hint_last, or
    // their attach_side/geometry-derived defaults — buildRouteRequest()
    // always populates both).
    //
    // If the grid's own first/last leg ALREADY runs in the hinted direction
    // (common — grid corners live at cell-center coordinates, only slightly
    // off the anchor's exact coordinate), extend that same leg to the exact
    // coordinate by adjusting the corner in place rather than inserting a
    // new point. Inserting unconditionally (the previous approach) leaves
    // the grid's original corner in the array too, producing a spurious
    // "wrong way, then back" leg between the new elbow and the old one —
    // e.g. anchor at y=-104 with the grid's real corner at cell-center
    // y=-132 rendered as a ~28px detour up and back down before continuing.
    // Only insert a genuine new elbow when the grid's leg runs the other way.
    // Check first segment
    if (pts.length >= 2) {
      const gridFirstHorizontal = origStart[1] === pts[1][1];
      const gridFirstVertical = origStart[0] === pts[1][0];
      if (req._hintSourceFirst === 'anchor_side' || req._hintSourceFirst === 'anchor_stub') {
        // The stub (computePath's _applyCardinalStubs) already guarantees
        // the true departure direction externally, via a separate fixed
        // segment before req.a — this inner leg just needs to connect
        // orthogonally to the exact stub point, on whichever axis the
        // grid's own path already shares with it. Re-enforcing a specific
        // axis here too (the modeHint-driven branches below) is redundant
        // and, when the grid's own natural axis differs, inserts a spurious
        // near-zero elbow that starves corner rounding right at the stub —
        // e.g. a 2-3px "phantom" segment between the stub's exact endpoint
        // and the grid's nearest cell, capping that corner's radius far
        // below the configured value even though real room exists nearby.
        if (gridFirstHorizontal) {
          pts[1] = [pts[1][0], pts[0][1]];
        } else if (gridFirstVertical) {
          pts[1] = [pts[0][0], pts[1][1]];
        } else if (pts[0][0] !== pts[1][0] && pts[0][1] !== pts[1][1]) {
          pts.splice(1, 0, [pts[1][0], pts[0][1]]);
        }
      } else if (req._hintSourceFirst === 'channel_axis' || req._hintSourceFirst === 'continuation') {
        // Degenerate-axis relief, mirroring the last-move reshape's own
        // (this session's fix): when this leg's raw endpoints already
        // share the REQUIRED axis's own coordinate, forcing the
        // reconstructed path onto the (unsatisfiable) required axis
        // anyway would insert a spurious elbow trying to fake an
        // impossible direction. Confirmed as a real, reported bug: this
        // exact reshape (previously always falling into the generic soft
        // branch below, which has no such relief) undid the neighbor
        // loop's own correctly-directioned departure from a previous
        // corridor's exit.
        const wantsHorizontalFirst = req._hintSourceFirst === 'channel_axis' ? req._channelAxisHorizontalFirst : req._continuationHorizontalFirst;
        const requiredAxisFlow = wantsHorizontalFirst ? 0 : 1;
        if (req.a[requiredAxisFlow] !== req.b[requiredAxisFlow]) {
          if (wantsHorizontalFirst && gridFirstHorizontal) {
            pts[1] = [pts[1][0], pts[0][1]];
          } else if (!wantsHorizontalFirst && gridFirstVertical) {
            pts[1] = [pts[0][0], pts[1][1]];
          } else if (pts[0][0] !== pts[1][0] && pts[0][1] !== pts[1][1]) {
            if (wantsHorizontalFirst) {
              pts.splice(1, 0, [pts[1][0], pts[0][1]]);
            } else {
              pts.splice(1, 0, [pts[0][0], pts[1][1]]);
            }
          }
        } else if (pts[0][0] !== pts[1][0] && pts[0][1] !== pts[1][1]) {
          // The degenerate-axis relief above only ever means "don't force a
          // SPECIFIC axis when the requirement can't be satisfied" — it
          // must not also waive the more basic requirement that the
          // segment be orthogonal AT ALL. Confirmed as a real, reported
          // bug (mirrors the last-move reshape's own identical gap, found
          // in the same investigation): a degenerate required axis let a
          // genuinely DIAGONAL first segment through untouched, since the
          // whole block above was skipped whenever the axis was
          // degenerate — structurally impossible for this Manhattan-only
          // router to render correctly. Same corrective-elbow construction
          // as the non-degenerate "genuinely diagonal" case above.
          if (wantsHorizontalFirst) {
            pts.splice(1, 0, [pts[1][0], pts[0][1]]);
          } else {
            pts.splice(1, 0, [pts[0][0], pts[1][1]]);
          }
        }
      } else if (wasSameCellCollapse) {
        // gridFirstHorizontal/gridFirstVertical compare origStart (the
        // grid's own pre-snap point) against pts[1] — meaningful for the
        // normal case below, where origStart is the grid's own genuine
        // natural corner. For a same-cell collapse, origStart is instead
        // just the single collapsed cell's own center (see the guard just
        // above), unrelated to either real endpoint — so that comparison
        // is pure noise here, not a "does the grid's natural shape already
        // match" signal. pts[0]/pts[1] are ALREADY the real, distinct,
        // snapped req.a/req.b at this point (see "Ensure final destination
        // snapping" above) — test THEM directly instead. Confirmed as a
        // real, live bug: a leg whose raw endpoints round to the same grid
        // cell (e.g. an interior corridor hop shorter than one
        // grid_resolution) had its own already-correct 2-point orthogonal
        // segment overwritten by the noise-driven branches below, so both
        // points matched — collapsing it into a single repeated point,
        // which rendered as a diagonal once concatenated with the
        // preceding splice (the stub, or another leg's own endpoint).
        if (pts[0][0] !== pts[1][0] && pts[0][1] !== pts[1][1]) {
          const wantsHorizontalFirst = req.modeHint !== 'yx';
          if (wantsHorizontalFirst) {
            pts.splice(1, 0, [pts[1][0], pts[0][1]]);
          } else {
            pts.splice(1, 0, [pts[0][0], pts[1][1]]);
          }
        }
        // else: already orthogonal (the common case for a short, direct
        // hop) — leave the two exact, real points exactly as snapped.
      } else {
        const wantsHorizontalFirst = req.modeHint !== 'yx';
        if (wantsHorizontalFirst && gridFirstHorizontal) {
          pts[1] = [pts[1][0], pts[0][1]];
        } else if (!wantsHorizontalFirst && gridFirstVertical) {
          pts[1] = [pts[0][0], pts[1][1]];
        } else if (pts[0][0] !== pts[1][0] && pts[0][1] !== pts[1][1]) {
          if (wantsHorizontalFirst) {
            pts.splice(1, 0, [pts[1][0], pts[0][1]]);
          } else {
            pts.splice(1, 0, [pts[0][0], pts[1][1]]);
          }
        }
      }
    }
    // Check last segment (same relaxation for attach_side-derived hints —
    // see the first-segment comment above)
    let lastIdx = pts.length - 1;
    if (lastIdx >= 1) {
      const gridLastHorizontal = origEnd[1] === pts[lastIdx-1][1];
      const gridLastVertical = origEnd[0] === pts[lastIdx-1][0];
      if (req._hintSourceLast === 'attach_side' || req._hintSourceLast === 'attach_stub') {
        if (gridLastHorizontal) {
          pts[lastIdx-1] = [pts[lastIdx-1][0], pts[lastIdx][1]];
        } else if (gridLastVertical) {
          pts[lastIdx-1] = [pts[lastIdx][0], pts[lastIdx-1][1]];
        } else if (pts[lastIdx-1][0] !== pts[lastIdx][0] && pts[lastIdx-1][1] !== pts[lastIdx][1]) {
          pts.splice(lastIdx, 0, [pts[lastIdx-1][0], pts[lastIdx][1]]);
        }
      } else if (req._hintSourceLast === 'channel_axis' || req._hintSourceLast === 'continuation') {
        // Hard requirement, unlike attach_side (soft, reversal-only) or the
        // generic geometry-preference branch below: a corridor crossing's
        // arrival direction is non-negotiable — arriving on the wrong axis
        // means the rendered path doesn't actually travel along the
        // corridor's own configured direction. The generic branches only
        // ever recognize "already matches" or "genuinely diagonal" — they
        // silently do nothing when the segment is ALREADY orthogonal but on
        // the WRONG axis, which can happen once the first-segment fix above
        // (which doesn't know about this hard constraint) has already
        // picked a shape. Confirmed as a real bug: a short trunk-join leg's
        // first-segment fix picked the geometry-preferred axis, incidentally
        // leaving the last segment orthogonal on the axis this hard
        // requirement forbids.
        // 'continuation' is grouped in here alongside 'channel_axis' —
        // mirroring the first-segment reshape above (line ~1797), which
        // already treats the two sources identically — rather than left to
        // fall through to the generic branch below. Confirmed as a real,
        // reported bug: the generic branch has no awareness that
        // pts[lastIdx-1] can BE the leg's own true, immovable start
        // (req.a, when lastIdx===1) and no orthogonality guard, so on a
        // same-grid-cell-collapse leg (origStart/origEnd both equal the
        // single collapsed cell's own center) it could blindly overwrite
        // req.a's exact coordinate with the goal's, based purely on a
        // coincidental match against that degenerate origEnd — collapsing
        // an already-correct 2-point orthogonal leg into two identical
        // points, which then rendered as a visible diagonal once
        // concatenated with the previous leg/stub's own real endpoint.
        // NOTE: deliberately NOT reusing gridLastHorizontal/gridLastVertical
        // here — those compare origEnd (the grid's pre-snap natural last
        // point) against pts[lastIdx-1], which is a reasonable proxy for a
        // simple 2-point leg (where pts[lastIdx-1] is the true start) but
        // becomes a stale, unrelated comparison once the path has 3+ points
        // (pts[lastIdx-1] is then a real interior elbow that may coincidentally
        // share a coordinate with origEnd for reasons that have nothing to do
        // with whether the ACTUAL final segment is orthogonal) — and, as
        // above, can be flat-out WRONG for a same-cell-collapsed leg, where
        // origEnd is not a genuine "grid's natural approach" reference at
        // all. Confirmed as a real bug: a 4-point channel-crossing leg had a
        // genuinely diagonal final segment while gridLastHorizontal still
        // read true by coincidence, so this hard check must test the real,
        // current segment directly instead.
        const actuallyHorizontal = pts[lastIdx-1][1] === pts[lastIdx][1];
        const actuallyVertical = pts[lastIdx-1][0] === pts[lastIdx][0];
        const wantsHorizontalLast = req._hintSourceLast === 'channel_axis' ? req._channelAxisHorizontalLast : req._continuationHorizontalLast;
        // Degenerate-axis relief, mirroring the main neighbor loop's own
        // (this session's earlier fix): when this leg's raw endpoints
        // already share the REQUIRED axis's own coordinate, forcing the
        // reconstructed path's final segment onto that axis anyway is
        // geometrically backwards — the leg's true, unavoidable direction
        // is the OTHER axis, and the neighbor loop already validated
        // (there, via the continuationDir fallback when this exact
        // degenerate case applies) that its own natural final segment is
        // correct. Confirmed as a real, reported bug: this reshape step
        // had no equivalent relief at all, so it force-corrected an
        // already-correct vertical final segment into a horizontal one,
        // reintroducing the exact reversal the neighbor loop's own
        // continuationDir fallback had just prevented.
        const requiredAxisFlow = wantsHorizontalLast ? 0 : 1;
        const requiredAxisDegenerate = req.a[requiredAxisFlow] === req.b[requiredAxisFlow];
        // The degenerate-axis relief only ever means "don't force a SPECIFIC
        // axis when the requirement can't be satisfied" — it must NOT also
        // waive the more basic requirement that the segment be orthogonal
        // AT ALL. Confirmed as a real, reported bug: `requiredAxisDegenerate`
        // alone short-circuited this to "already correct" even when the
        // grid's own reconstructed last segment was genuinely DIAGONAL
        // (changing both x and y at once) — structurally impossible for
        // this Manhattan-only router to render correctly, yet nothing
        // downstream re-validates axis-alignment once this reshape accepts
        // a leg as done. `orthogonal` gates the whole thing now: a diagonal
        // segment always falls through to the existing fix logic below
        // (which already handles "genuinely diagonal" explicitly), degenerate
        // axis or not — only an ALREADY-orthogonal segment can be waved
        // through by the degenerate-axis relief.
        const orthogonal = actuallyHorizontal || actuallyVertical;
        const alreadyCorrect = orthogonal && (requiredAxisDegenerate || (wantsHorizontalLast ? actuallyHorizontal : actuallyVertical));
        if (!alreadyCorrect) {
          if (!actuallyHorizontal && !actuallyVertical) {
            // Genuinely diagonal. The naive fix (insert
            // [pts[lastIdx-1][0], pts[lastIdx][1]] or its mirror) can leave
            // a needlessly SHORT segment when pts[lastIdx-1] is itself just
            // the grid's rough cell-center approximation sitting close to
            // (but not exactly on) the true snap coordinate — confirmed as a
            // real case: a grid corner 5px off from the exact required
            // point produced a tiny reversal-adjacent segment that then
            // capped corner-rounding far below the configured radius. If
            // the point before pts[lastIdx-1] already shares the coordinate
            // the new elbow would keep from pts[lastIdx-1], pts[lastIdx-1]
            // is redundant — replace it instead of inserting alongside it,
            // collapsing the rough grid corner directly into the exact one.
            const newElbow = wantsHorizontalLast
              ? [pts[lastIdx-1][0], pts[lastIdx][1]]
              : [pts[lastIdx][0], pts[lastIdx-1][1]];
            const precedingStillValid = lastIdx >= 2 && (
              wantsHorizontalLast
                ? pts[lastIdx-2][0] === newElbow[0]
                : pts[lastIdx-2][1] === newElbow[1]
            );
            if (precedingStillValid) {
              pts[lastIdx-1] = newElbow;
            } else {
              pts.splice(lastIdx, 0, newElbow);
            }
          } else if (lastIdx >= 2) {
            // Already orthogonal, but on the wrong axis. Can't fix by
            // inserting a point built from pts[lastIdx-1]/pts[lastIdx]
            // alone — combining their own coordinates just reproduces one
            // of them, since they already share an axis. Replace
            // pts[lastIdx-1] using the point before it as the "free"
            // reference coordinate instead, which keeps the PRECEDING
            // segment orthogonal too (possibly on a different axis than
            // before — still valid, since all that's required there is
            // axis-alignment, not a specific one).
            pts[lastIdx-1] = wantsHorizontalLast
              ? [pts[lastIdx-2][0], pts[lastIdx][1]]
              : [pts[lastIdx][0], pts[lastIdx-2][1]];
          }
          // lastIdx === 1 with an already-wrong-axis 2-point path is a
          // narrow residual edge case (pts[lastIdx-1] is the true start,
          // req.a, which must not move) — left unfixed rather than risk a
          // worse detour; needs req.a/req.b already perfectly axis-aligned
          // on exactly the wrong axis, not observed in practice.
        }
      } else if (wasSameCellCollapse) {
        // Mirrors the first-segment generic branch's own identical fix
        // above — same reasoning, same bug (gridLastHorizontal/
        // gridLastVertical compare origEnd, meaningless noise for a
        // same-cell collapse where origEnd is just the collapsed cell's
        // own center, not the mate's genuine natural approach).
        if (pts[lastIdx-1][0] !== pts[lastIdx][0] && pts[lastIdx-1][1] !== pts[lastIdx][1]) {
          const wantsHorizontalLast = req.modeHintLast === 'yx';
          if (wantsHorizontalLast) {
            pts.splice(lastIdx, 0, [pts[lastIdx-1][0], pts[lastIdx][1]]);
          } else {
            pts.splice(lastIdx, 0, [pts[lastIdx][0], pts[lastIdx-1][1]]);
          }
        }
      } else {
        const wantsHorizontalLast = req.modeHintLast === 'yx';
        if (wantsHorizontalLast && gridLastHorizontal) {
          pts[lastIdx-1] = [pts[lastIdx-1][0], pts[lastIdx][1]];
        } else if (!wantsHorizontalLast && gridLastVertical) {
          pts[lastIdx-1] = [pts[lastIdx][0], pts[lastIdx-1][1]];
        } else if (pts[lastIdx-1][0] !== pts[lastIdx][0] && pts[lastIdx-1][1] !== pts[lastIdx][1]) {
          if (wantsHorizontalLast) {
            pts.splice(lastIdx, 0, [pts[lastIdx-1][0], pts[lastIdx][1]]);
          } else {
            pts.splice(lastIdx, 0, [pts[lastIdx][0], pts[lastIdx-1][1]]);
          }
        }
      }
    }
    // If compression produced a single diagonal segment, insert a Manhattan elbow.
    if (pts.length === 2) {
      const [sx, sy] = pts[0];
      const [tx, ty] = pts[1];
      if (sx !== tx && sy !== ty) {
        const mode = (req.modeHint === 'yx') ? 'yx' : 'xy';
        if (mode === 'yx') {
          pts.splice(1, 0, [sx, ty]);
        } else {
          pts.splice(1, 0, [tx, sy]);
        }
      }
    }

    const bendW = (this.config?.cost_defaults?.bend ?? 10);
    const proxW = (this.config?.cost_defaults?.proximity ?? 4);
    const { penalty: proxPenalty } = this._segmentProximityPenalty(pts, req.clearance, req.proximity, proxW);
    // Reporting only — geometry for prefer/avoid channels is now decided
    // during the A* search itself via the per-cell cost bias (chanCost,
    // above), not by nudging the already-found path afterward. Force
    // channels never reach this method at the top level (computePath routes
    // them through _computeForceRouted instead), so there's nothing left
    // here that needs to *shape* pts toward a channel.
    const channelInfo = this._channelDelta(pts, req);
    const totalCost = this._costComposite(pts, bendW, proxW, proxPenalty, channelInfo.delta);
    const d = this._polylineToPath(pts);
    return {
      d,
      pts,
      meta: {
        strategy: flags.smart ? 'grid-smart-preface' : 'grid',
        cost: totalCost,
        segments: pts.length - 1,
        bends: Math.max(0, pts.length - 2),
        grid: { resolution: res, iterations },
        ...(req.channels?.length ? {
          channel: {
            mode: channelInfo.mode,
            insidePx: channelInfo.inside,
            outsidePx: channelInfo.outside,
            coveragePct: Number((channelInfo.coverage*100).toFixed(1)),
            deltaCost: channelInfo.delta,
            forcedOutside: channelInfo.forcedOutside
          }
        } : {})
      }
    };
  }

  _buildOccupancy(cols, rows, res, clearance, originX = 0, originY = 0) {
    // 0 = free, 1 = blocked
    const occ = Array.from({ length: rows }, () => new Uint8Array(cols));
    if (!this._obstacles.length) return occ;
    for (const ob of this._obstacles) {
      // Obstacle bounds are world coordinates; make them grid-relative before
      // the floor/clamp below, same as w2c/h2c in _computeGrid — otherwise an
      // obstacle entirely in negative-origin territory silently never gets
      // marked (c0/r0 clamp to 0, c1/r1 stay negative, the marking loop below
      // never executes).
      const x1 = ob.x1 - clearance - originX;
      const y1 = ob.y1 - clearance - originY;
      const x2 = ob.x2 + clearance - originX;
      const y2 = ob.y2 + clearance - originY;

      // Mark every grid cell a real point somewhere inside the obstacle
      // could snap to. Must match _computeGrid's own w2c/h2c conversion
      // (Math.round, not floor) exactly — a floor-based range here can
      // leave a gap: a world y strictly inside an obstacle (e.g. y=793
      // inside a box spanning 760-810) can ROUND to a cell (17, at
      // res=48) that a FLOOR-based marking (rows 15-16) never covered,
      // silently letting a path point land there as if unobstructed.
      // Confirmed as a real, reported bug: a discovered trunk's own
      // crossing leg cut straight through a control's box because its own
      // A* search never saw that cell as blocked at all — not a
      // trunk-specific issue, a plain rounding mismatch between how
      // obstacles get marked and how every path point gets snapped,
      // latent since _buildOccupancy was written. Math.round on both
      // bounds is provably correct here (not just a looser floor/ceil
      // approximation): rounding is monotonic, so the set of cells any
      // point in [lo,hi] can round into is exactly [round(lo/res),
      // round(hi/res)] inclusive.
      const c0 = Math.max(0, Math.round(x1 / res));
      const r0 = Math.max(0, Math.round(y1 / res));
      const c1 = Math.min(cols-1, Math.round(x2 / res));
      const r1 = Math.min(rows-1, Math.round(y2 / res));

      for (let r=r0; r<=r1; r++) {
        const row = occ[r];
        for (let c=c0; c<=c1; c++) {
          row[c] = 1;
        }
      }
    }
    return occ;
  }

  /**
   * Per-cell additive A* traversal-cost delta from a line's referenced
   * 'prefer'/'avoid' channels — negative (discount) inside a prefer channel,
   * positive (penalty) inside an avoid channel, scaled by that channel's own
   * `weight`. Unlike _buildOccupancy (global obstacles, shared by every
   * line), this is built per referencing line's own channel subset — a line
   * that doesn't reference a channel must see zero bias from it. Mirrors
   * _buildOccupancy's floor/clamp cell-marking loop for consistency.
   *
   * Returns three grids rather than one: a 'prefer' discount is only
   * awarded to a move that actually travels along the channel's configured
   * `direction` — otherwise a line that merely clips through the box on an
   * unrelated (e.g. perpendicular) leg gets full credit for "using" the
   * channel with no incentive to ever turn and travel through it the way
   * it's configured, which is exactly what a direction-agnostic single
   * grid produced in practice (confirmed: a line's vertical leg happened to
   * pass through a horizontal channel's x-range and got the discount
   * without ever entering horizontally). 'avoid' has no such distinction —
   * avoiding an area is symmetric regardless of approach direction — so it
   * always lands in `anyDir`.
   * @param {number} cols
   * @param {number} rows
   * @param {number} res - grid resolution (viewBox units per cell)
   * @param {number} originX
   * @param {number} originY
   * @param {string[]} channelIds - req.channels (the line's route_channels)
   * @returns {{ anyDir: Float32Array[], horizOnly: Float32Array[], vertOnly: Float32Array[] }}
   */
  _buildChannelCostGrid(cols, rows, res, originX, originY, channelIds) {
    const anyDir = Array.from({ length: rows }, () => new Float32Array(cols));
    const horizOnly = Array.from({ length: rows }, () => new Float32Array(cols));
    const vertOnly = Array.from({ length: rows }, () => new Float32Array(cols));
    if (!channelIds || !channelIds.length) return { anyDir, horizOnly, vertOnly };
    const idSet = new Set(channelIds);
    const relevant = this._channels.filter(c => idSet.has(c.id) && (c.mode === 'prefer' || c.mode === 'avoid'));
    if (!relevant.length) return { anyDir, horizOnly, vertOnly };
    // Scaled against the existing flat per-step costs in _computeGrid's A*
    // loop (base 1, turnPenalty default 2, hintPenalty default 6) so weight
    // has a real, monotonic effect without either doing nothing or
    // dominating the search entirely at weight:1.
    const preferBias = Number(this.config.channel_prefer_bias ?? 0.9);
    const avoidBias = Number(this.config.channel_avoid_bias ?? 3);
    for (const chan of relevant) {
      const c0 = Math.max(0, Math.floor((chan.x1 - originX) / res));
      const r0 = Math.max(0, Math.floor((chan.y1 - originY) / res));
      const c1 = Math.min(cols - 1, Math.floor((chan.x2 - originX) / res));
      const r1 = Math.min(rows - 1, Math.floor((chan.y2 - originY) / res));
      let target, delta;
      if (chan.mode === 'avoid') {
        target = anyDir;
        delta = avoidBias * chan.weight * this._channelAvoidMultiplier;
      } else {
        target = chan.direction === 'horizontal' ? horizOnly : vertOnly;
        delta = -preferBias * chan.weight;
      }
      for (let r = r0; r <= r1; r++) {
        const row = target[r];
        for (let c = c0; c <= c1; c++) row[c] += delta; // overlapping channels sum
      }
    }
    return { anyDir, horizOnly, vertOnly };
  }

  /**
   * Per-cell additive A* traversal-cost penalty for moving ORTHOGONALLY
   * across another already-routed line's registered segment — the mirror
   * image of _buildChannelCostGrid's prefer-direction discount, but always
   * non-negative (a deterrent, not a discount), so unlike a 'prefer' bias it
   * never threatens A*'s heuristic admissibility (see MIN_STEP_COST/h()'s
   * own comment) and needs no h=0/Dijkstra fallback.
   *
   * A horizontal registered segment only ever writes into `vert` (a
   * VERTICAL move through one of its cells crosses it); a vertical segment
   * only ever writes into `horiz`. This is deliberately disjoint from
   * _buildChannelCostGrid's horizOnly/vertOnly reward tables — parallel
   * travel through a trunk's cell keeps earning that reward and is
   * structurally exempt from this penalty (they never populate the same
   * grid from the same source segment), while a perpendicular move through
   * that same cell only ever sees this penalty.
   * @param {number} cols
   * @param {number} rows
   * @param {number} res
   * @param {number} originX
   * @param {number} originY
   * @param {string} askingLineId - never penalize a line for crossing its own in-progress route
   * @param {string[]} [exemptChanIds] - trunk/channel ids this candidate is actively chaining through (see _computeCorridorRouted's legBase) — their occupants are exempt WITHIN that trunk's own bounds, not blanket
   * @returns {{ horiz: Float32Array[], vert: Float32Array[] }}
   */
  /**
   * All-or-nothing guard for `_channelCrossingPoints`'s entry-taper
   * candidate: true when taking `candidateFlow` risks a grid-quantization
   * alias with ANY OTHER line's own already-registered segment that has
   * nothing to do with this crossing — see the taper's own call site for
   * the full bug writeup. Deliberately mirrors this file's own two
   * DIFFERENT quantization functions over the same grid rather than
   * inventing a third: `Math.floor` for a registered segment's own cell
   * (matching this method's sibling, _buildCrossingCostGrid, immediately
   * below) vs `Math.round` for the taper's own candidate coordinate
   * (matching _computeGrid's own w2c/h2c).
   *
   * NOT scoped to bundle-mates: first shipped scoped to this channel's own
   * `members` only, on the theory that the reported bug was specifically
   * about two BUNDLE-MATES' own approach rows aliasing. Confirmed as too
   * narrow by a live follow-up report: the exact same alias, same
   * mechanism, fired against a completely UNRELATED line's segment (not a
   * member of this channel at all) that merely happened to sit one grid
   * cell away. The false-positive-alias risk this guard exists to catch has
   * nothing to do with mate status — `_buildCrossingCostGrid`'s
   * parallel-overlap penalty already applies to ANY other line's segment,
   * mate or not (mate-scoped exemption only ever narrows THAT check's own
   * `regions`, a separate mechanism this guard doesn't touch) — so this
   * guard checks every registered segment instead. This stays safe against
   * the same-session precedent of NOT broadening exemptions blindly: unlike
   * that reverted change, this is never an exemption from a real cost at
   * all — it only ever chooses "skip a purely cosmetic taper," which can't
   * make any route worse, only sometimes render a corner tighter than it
   * needed to be.
   *
   * Risk region: only the portion of the leg's cross-axis span OUTSIDE this
   * channel's own registered cross bounds is actually at risk —
   * _buildCrossingCostGrid's own overlapRegions exemption (scoped to the
   * shared corridor's bounds) already covers the inside portion regardless
   * of any alias. `crossTo` is always inside those bounds by construction
   * (see the caller's own clamp on throughCoord), so the outside portion,
   * if any, is a single interval on whichever side `crossFrom` sticks out.
   * @param {boolean} horizontal - this channel's own flow direction
   * @param {number} candidateFlow - the taper's own candidate entryFlow
   * @param {string} lineId - the line whose taper is being evaluated (never avoid its own segments)
   * @param {number} crossFrom - approach point's cross-axis coordinate
   * @param {number} crossLo - channel's own cross-axis lower bound
   * @param {number} crossHi - channel's own cross-axis upper bound
   * @returns {boolean}
   * @private
   */
  _taperAliasesRegisteredSegment(horizontal, candidateFlow, lineId, crossFrom, crossLo, crossHi) {
    if (!this._crossingAvoidEnabled || !this._crossings.length) return false;
    const riskLo = crossFrom < crossLo ? crossFrom : (crossFrom > crossHi ? crossHi : null);
    if (riskLo === null) return false; // leg's whole cross-span already sits inside chan's own bounds
    const riskHi = crossFrom < crossLo ? crossLo : crossFrom;
    const segDirection = horizontal ? 'vertical' : 'horizontal';
    const res = this._resolvedGridResolution();
    const vb = this.viewBox || [0, 0, 400, 200];
    const originFlow = horizontal ? vb[0] : vb[1];
    const candidateLine = Math.round((candidateFlow - originFlow) / res);
    for (const seg of this._crossings) {
      if (seg.lineId === lineId || seg.direction !== segDirection) continue;
      const segFlow = horizontal ? seg.x1 : seg.y1;
      const segCrossLo = horizontal ? seg.y1 : seg.x1;
      const segCrossHi = horizontal ? seg.y2 : seg.x2;
      if (segCrossHi < riskLo || segCrossLo > riskHi) continue; // no real cross-axis overlap
      if (Math.floor((segFlow - originFlow) / res) === candidateLine) return true; // quantization alias
    }
    return false;
  }

  _buildCrossingCostGrid(cols, rows, res, originX, originY, askingLineId, exemptChanIds = []) {
    const horiz = Array.from({ length: rows }, () => new Float32Array(cols)); // penalizes horizontal moves
    const vert = Array.from({ length: rows }, () => new Float32Array(cols)); // penalizes vertical moves
    if (!this._crossingAvoidEnabled || !this._crossings.length) return { horiz, vert };
    // Bundle-mates don't repel each other via the PERPENDICULAR (crossing)
    // check — unchanged, still a blanket per-line exemption, exactly as
    // originally designed and tuned across many earlier rounds this
    // session: lines sharing a trunk coordinate via lane assignment, and
    // their entry/exit stubs, necessarily sit right next to every other
    // member's path; penalizing those as "crossings" pushed a trunk's own
    // creator OFF its own centerline the moment a joiner registered its
    // stubs (confirmed: an unobstructed straight creator detoured a full
    // grid row to dodge its joiner's two stub cells). Confirmed AGAIN,
    // this session, that narrowing this specific (perpendicular) blanket
    // exemption to the shared trunk's own bounds — a natural-looking
    // extension of the parallel-overlap fix below — destabilizes several
    // already-verified scenarios from earlier this session (a genuine
    // regression, not just a shifted assertion: one hard-won config from
    // Rounds 4-6 went from 0 crossings back to 2). Two mates' OTHER,
    // unrelated segments crossing each other perpendicularly elsewhere in
    // their routes is a normal, often-unavoidable shape a real circuit
    // board also has — unlike a PARALLEL full overlap (never legitimate
    // outside the shared trunk, see below), so the original blanket
    // design was correct here and is left untouched.
    const perpMates = new Set();
    for (const t of this._trunks) {
      if (!t.members?.has(askingLineId)) continue;
      for (const id of t.members.keys()) perpMates.add(id);
    }
    for (const chanId of exemptChanIds) {
      const t = this._trunks.find(x => x.id === chanId);
      if (!t) continue;
      if (t.sourceLineId) perpMates.add(t.sourceLineId);
      for (const id of t.members?.keys() ?? []) perpMates.add(id);
    }
    // Parallel-overlap exemption — scoped to the actual SHARED TRUNK's own
    // registered bounds, not a mate's entire route. This check is BRAND
    // NEW this session (see this function's own docblock), so unlike the
    // perpendicular case above it has no prior blanket-exemption behavior
    // to preserve — a mate's segment outside the shared trunk's bounds was
    // never exempt from it in the first place. Confirmed as the fix for a
    // real, reported bug: a line that had joined a trunk originating from
    // another line's own short stub run routed straight on top of that
    // SAME line's own, entirely unrelated continuation elsewhere in its
    // route, for 40+ units.
    const overlapRegions = new Map();
    for (const t of this._trunks) {
      if (!t.members?.has(askingLineId)) continue;
      for (const id of t.members.keys()) {
        if (id === askingLineId) continue;
        if (!overlapRegions.has(id)) overlapRegions.set(id, []);
        overlapRegions.get(id).push(t);
      }
    }
    for (const chanId of exemptChanIds) {
      const t = this._trunks.find(x => x.id === chanId);
      if (!t) continue;
      const occupants = new Set(t.members?.keys() ?? []);
      if (t.sourceLineId) occupants.add(t.sourceLineId);
      for (const id of occupants) {
        if (id === askingLineId) continue;
        if (!overlapRegions.has(id)) overlapRegions.set(id, []);
        overlapRegions.get(id).push(t);
      }
    }
    // Search-time parallel-overlap AWARENESS (as opposed to the
    // whole-candidate _segmentCrossingPenalty check, which always applies)
    // is deliberately scoped to ONLY the legs of an actively-evaluated
    // corridor-join candidate (`exemptChanIds.length > 0` — see
    // _computeCorridorRouted's legBase). Tried unconditionally (any line's
    // any search) first and reverted: even a small, nonzero bias
    // destabilized 5 OTHER, already-verified scenarios from earlier
    // rounds this session (confirmed magnitude-independent — weight 1
    // regressed the identical set of tests as weight 5), which a purely
    // ADDITIVE per-cell search bias applied to literally every line's
    // every search apparently has enough reach to do. Scoping it to only
    // active corridor-candidate legs is sufficient on its own: the
    // corridor candidate's own tail leg (which needs this awareness to
    // avoid landing on another line's unrelated track) gets it, while the
    // "plain" candidate it's compared against needs no equivalent
    // awareness — _segmentCrossingPenalty (unconditional, no exemption of
    // any kind) still penalizes plain's own overlapping shape in the
    // final whole-candidate comparison, correctly making the
    // now-overlap-free corridor candidate win instead. Confirmed
    // empirically to fix the reported bug with zero regressions anywhere
    // in the full suite.
    const overlapWeight = Number(this.config?.cost_defaults?.overlap ?? 5);
    const parallelBias = exemptChanIds.length ? overlapWeight * res : 0;
    for (const seg of this._crossings) {
      if (seg.lineId === askingLineId) continue;
      const perpExempt = perpMates.has(seg.lineId);
      const regions = overlapRegions.get(seg.lineId);
      const c0 = Math.max(0, Math.floor((seg.x1 - originX) / res));
      const r0 = Math.max(0, Math.floor((seg.y1 - originY) / res));
      const c1 = Math.min(cols - 1, Math.floor((seg.x2 - originX) / res));
      const r1 = Math.min(rows - 1, Math.floor((seg.y2 - originY) / res));
      const perpendicular = seg.direction === 'horizontal' ? vert : horiz;
      const parallel = seg.direction === 'horizontal' ? horiz : vert;
      for (let r = r0; r <= r1; r++) {
        const worldY = r * res + originY;
        const prow = perpendicular[r];
        const arow = parallel[r];
        for (let c = c0; c <= c1; c++) {
          if (!perpExempt) prow[c] += this._crossingAvoidBias; // overlapping crossings sum
          if (!parallelBias) continue;
          if (regions) {
            const worldX = c * res + originX;
            const exempt = regions.some(t => worldX >= t.x1 && worldX <= t.x2 && worldY >= t.y1 && worldY <= t.y2);
            if (exempt) continue;
          }
          arow[c] += parallelBias;
        }
      }
    }
    return { horiz, vert };
  }

  /**
   * A corridor's own flow-axis-projected reference point, used ONLY to
   * determine an ADJACENT chain member's relative FLOW direction (never
   * lane offset) — deliberately independent of _trunkLaneAssignment
   * (computing what THIS feeds into would be circular). The corridor's
   * own geometric center (crossCenter when a stable one exists, else the
   * bounds midpoint) is a safe proxy specifically because flow DIRECTION
   * (a sign, not a coordinate) is stable under the kind of small
   * cross-axis perturbation a lane offset represents — a corridor's own
   * flow-axis SPAN, not its exact through-coordinate, is what actually
   * decides which way a neighboring chain member lies.
   * @param {object} chan
   * @returns {number[]}
   * @private
   */
  _chainCorridorRef(chan) {
    const horizontal = chan.direction === 'horizontal';
    const flowMid = horizontal ? (chan.x1 + chan.x2) / 2 : (chan.y1 + chan.y2) / 2;
    const crossMid = Number.isFinite(chan.crossCenter) ? chan.crossCenter : (horizontal ? (chan.y1 + chan.y2) / 2 : (chan.x1 + chan.x2) / 2);
    return horizontal ? [flowMid, crossMid] : [crossMid, flowMid];
  }

  /**
   * +1 if this line travels in the INCREASING direction along
   * `chainChannels[i]`'s own flow axis, -1 if decreasing, 0 if genuinely
   * degenerate (both neighbors project to the identical flow coordinate —
   * see _chainCanonicalIndex, which never picks an index whose flowSign
   * would be 0 as canonical). Uses each NEIGHBORING chain member's own
   * reference point (_chainCorridorRef) or, at a chain boundary, the
   * line's true raw endpoint — never the corridor's own lane-offset
   * entry/exit, which doesn't exist yet at the point _chainSideAssignment
   * needs this (computed once, before the real per-corridor
   * crossing-point loop runs — see _computeCorridorRoutedAttempt's own
   * call site).
   * @param {object[]} chainChannels
   * @param {number} i
   * @param {number[]} rawA
   * @param {number[]} rawB
   * @returns {number}
   * @private
   */
  _chainFlowSign(chainChannels, i, rawA, rawB) {
    const chan = chainChannels[i];
    const horizontal = chan.direction === 'horizontal';
    const flow = horizontal ? 0 : 1;
    const prevPoint = i > 0 ? this._chainCorridorRef(chainChannels[i - 1]) : rawA;
    const nextPoint = i < chainChannels.length - 1 ? this._chainCorridorRef(chainChannels[i + 1]) : rawB;
    if (!prevPoint || !nextPoint) return 0;
    return Math.sign(nextPoint[flow] - prevPoint[flow]);
  }

  /**
   * This line's own corridorFlowFactor (see that module-level function's
   * docblock) at `chainChannels[i]` — the propagation factor Phase 1
   * multiplies a lean by to carry a consistent side across a chain, and
   * Phase 2 (`pairOrderHandedness`) compares between two different lines.
   * @param {object[]} chainChannels
   * @param {number} i
   * @param {number[]} rawA
   * @param {number[]} rawB
   * @returns {number}
   * @private
   */
  _chainKFactor(chainChannels, i, rawA, rawB) {
    const chan = chainChannels[i];
    return corridorFlowFactor(this._chainFlowSign(chainChannels, i, rawA, rawB), chan.direction === 'horizontal');
  }

  /**
   * The same refPoint/naturalLean computation _mergeOrRegisterTrunk itself
   * uses (see that method's own extensive comment on refPoint — UNCHANGED
   * here, just extracted so _chainSideAssignment can evaluate a corridor
   * other than the one currently being registered, without duplicating
   * "which raw endpoint is actually local to this run" a second time).
   * @param {object} chan
   * @param {number[]} rawA
   * @param {number[]} rawB
   * @returns {number}
   * @private
   */
  _naturalLeanAt(chan, rawA, rawB) {
    const horizontal = chan.direction === 'horizontal';
    const flow = horizontal ? 0 : 1;
    const cross = horizontal ? 1 : 0;
    const flowLo = horizontal ? chan.x1 : chan.y1;
    const flowHi = horizontal ? chan.x2 : chan.y2;
    const centerlineForSide = Number.isFinite(chan.crossCenter)
      ? chan.crossCenter
      : (horizontal ? (chan.y1 + chan.y2) / 2 : (chan.x1 + chan.x2) / 2);
    const refPoint = (rawA && rawB)
      ? (Math.abs(rawA[flow] - flowLo) <= Math.abs(rawB[flow] - flowHi) ? rawA : rawB)
      : (rawA || rawB);
    return refPoint ? (refPoint[cross] - centerlineForSide) : 0;
  }

  /**
   * Picks which end of a line's own chain (first or last corridor — the
   * only two structurally valid choices: naturalLean needs a real raw
   * endpoint genuinely adjacent to it, and only a chain's own two ends
   * ever have one; a middle corridor has none, and using one would
   * resurrect the exact "an interior run has nothing to do with a
   * far-away endpoint" bug class _naturalLeanAt's own refPoint fix was
   * built to prevent) is the more trustworthy anchor to propagate a
   * consistent side from. Same "whichever raw endpoint sits closer to its
   * own corridor's flow boundary" comparison _naturalLeanAt's own refPoint
   * selection already uses, applied here to choose between the two ENDS
   * instead of between the two endpoints of one single run.
   * @param {object[]} chainChannels
   * @param {number[]} rawA
   * @param {number[]} rawB
   * @returns {number} index into chainChannels, or -1 when no defensible
   *   anchor exists (a raw endpoint is missing)
   * @private
   */
  _chainCanonicalIndex(chainChannels, rawA, rawB) {
    if (!chainChannels.length || !rawA || !rawB) return -1;
    if (chainChannels.length === 1) return 0;
    const distToChan = (chan, raw) => {
      const horizontal = chan.direction === 'horizontal';
      const flow = horizontal ? 0 : 1;
      const flowLo = horizontal ? chan.x1 : chan.y1;
      const flowHi = horizontal ? chan.x2 : chan.y2;
      return Math.min(Math.abs(raw[flow] - flowLo), Math.abs(raw[flow] - flowHi));
    };
    const first = chainChannels[0];
    const last = chainChannels[chainChannels.length - 1];
    return distToChan(first, rawA) <= distToChan(last, rawB) ? 0 : chainChannels.length - 1;
  }

  /**
   * Orchestrates Phase 1's chain self-consistency propagation for one
   * line's own corridor chain: computes naturalLean at the canonical end
   * (via the existing, unchanged _naturalLeanAt formula) and propagates a
   * SIGN-ONLY consistent side to every OTHER corridor in the same chain
   * via the closed-form k-factor (see corridorFlowFactor's own docblock —
   * magnitude never propagates, only Math.sign of the transformed lean).
   * Reduces to a no-op for a single-corridor "chain" (nothing to
   * propagate to) and for a genuinely degenerate canonical end (k=0) —
   * both return null, meaning "no hint, use today's uncorrected
   * per-corridor local computation", never "assign side 0 everywhere".
   * Deliberately scoped this way even though a single-corridor line could
   * in principle still get a real, trivial `k`/`grounded:true` entry
   * (useful to Phase 2's `_pairwiseCrossCorridorOrder`, which wants a real
   * `k` for every corridor a potential seed-partner touches) — tried, and
   * reverted: activating `chainSides` for the single-corridor case changes
   * `_trunkLaneAssignment`'s leanOf from an Infinity fallback (an
   * unregistered line sorts to the OUTSIDE of a lane group) to a real,
   * finite value for every solo/discovered-trunk candidate evaluated
   * during a corridor-vs-plain cost comparison — confirmed to flip a
   * plain-vs-corridor routing choice in `diagonal-segment.test.js`, a
   * blast radius far too broad (touches essentially every routed line,
   * not just the narrow multi-line same-side tie-break class Phase 2
   * targets) for what it bought.
   *
   * chainChannels here is always the JOINER's own traversal chain; a
   * discovered trunk's own creator never has a side of its own regardless
   * (see _trunkLaneAssignment's existing creator handling, unaffected by
   * this hint).
   * `grounded` (Phase 2) marks whether a given entry IS the chain's own
   * canonical anchor — i.e. whether its own `lean` is this line's real,
   * locally-measured naturalLean at that corridor, not a value carried
   * over from elsewhere. Only a grounded corridor's own recorded
   * naturalLean magnitude is safe to compare directly against another
   * line's own (see `_bothGroundedAt`) — an ungrounded one's magnitude is
   * measured in a DIFFERENT corridor's local frame, scaled by `k`, with no
   * principled meaning as a distance at THIS corridor.
   * @param {object[]} chainChannels
   * @param {string} lineId
   * @param {number[]|null} rawA - null skips the assignment (returns null)
   * @param {number[]|null} rawB
   * @returns {Map<string, {side:number, lean:number, offsetRel:number, k:number, grounded:boolean}>|null}
   * @private
   */
  _chainSideAssignment(chainChannels, lineId, rawA, rawB) {
    if (!chainChannels || chainChannels.length < 2 || !rawA || !rawB) return null;
    const canonicalIdx = this._chainCanonicalIndex(chainChannels, rawA, rawB);
    if (canonicalIdx < 0) return null;
    const canonical = chainChannels[canonicalIdx];
    // The canonical corridor's own reference endpoint is used DIRECTLY —
    // never re-derived via _naturalLeanAt's own "closer of rawA/rawB"
    // ambiguity resolution, even though that's the exact formula
    // _mergeOrRegisterTrunk itself uses. Confirmed as a real, live bug
    // when it wasn't: _naturalLeanAt picks whichever raw endpoint sits
    // closer to THIS corridor's own x1/x2/y1/y2 — correct for
    // _mergeOrRegisterTrunk's own per-RUN use (that corridor argument is
    // always a specific line's own about-to-be-registered SPAN), but
    // wrong here, where `canonical` can be a DISCOVERED trunk whose own
    // bounds are the union of every member's registered span — for the
    // trunk's OWN creator, that's its full end-to-end run, often far
    // longer than a joiner's own local traversal through it. A joiner's
    // real, locally-relevant destination lost to its own textually-far
    // anchor purely because the anchor happened to sit close to the
    // trunk's own creator-defined span edge — reproduced live: a joiner
    // whose real destination sat on the correct (east) side of a shared
    // discovered trunk was assigned the wrong (west) side instead,
    // because its anchor (never actually near this trunk at all) read as
    // "closer" to the trunk's own oversized bounds than its destination
    // did, forcing it to cross back over the trunk creator's own line to
    // reach where it actually needed to go. _chainCanonicalIndex has
    // already resolved which endpoint is structurally adjacent to this
    // corridor — index 0 (first in the chain) is always rawA, the last
    // index is always rawB — there is no remaining ambiguity to re-derive.
    const canonicalHorizontal = canonical.direction === 'horizontal';
    const canonicalCross = canonicalHorizontal ? 1 : 0;
    const canonicalCenterline = Number.isFinite(canonical.crossCenter)
      ? canonical.crossCenter
      : (canonicalHorizontal ? (canonical.y1 + canonical.y2) / 2 : (canonical.x1 + canonical.x2) / 2);
    const canonicalRef = canonicalIdx === 0 ? rawA : rawB;
    const canonicalLean = canonicalRef[canonicalCross] - canonicalCenterline;
    const canonicalK = this._chainKFactor(chainChannels, canonicalIdx, rawA, rawB);
    if (canonicalK === 0) return null;
    const offsetRel = canonicalLean * canonicalK;
    const result = new Map();
    for (let i = 0; i < chainChannels.length; i++) {
      const chan = chainChannels[i];
      const k = this._chainKFactor(chainChannels, i, rawA, rawB);
      const lean = offsetRel * k;
      result.set(chan.id, { side: Math.sign(lean), lean, offsetRel, k, grounded: i === canonicalIdx });
    }
    return result;
  }

  /**
   * Lane assignment for one line at one corridor (config channel or
   * discovered trunk) — a PURE function of the corridor's current member
   * set, recomputed fresh on every call. Deliberately NOT a stored,
   * insertion-order map: a stateful "who registered first" assignment
   * (the former _channelLineIndex) was the last piece of per-corridor
   * bookkeeping with no purge/versioning discipline, and pre-seeding it at
   * trunk creation to fix the creator-lane gap demonstrably broke
   * discovery-loop convergence (transient trunks left permanent lane
   * reservations behind — see ROUTING_ENGINE_BRIEF.md §7). A pure
   * function of the CURRENT member set can't accumulate history-dependent
   * drift across passes by construction; membership changes bump
   * _registryVersion (see _registerLineSegments), which is what forces
   * affected lines to recompute with fresh assignments.
   *
   * Discovered trunk: the creator (sourceLineId) implicitly holds lane 0
   * at offset 0 — its own path IS the centerline (crossCenter), so it
   * never moves. Joiners (member set minus creator, plus the asking line)
   * are grouped by their recorded NATURAL SIDE (see
   * _mergeOrRegisterTrunk — which side of the centerline each joiner's own
   * true, un-bundled endpoints actually lean toward, a pure function of
   * their own geometry, never a prior pass's lane offset): negative-side
   * joiners get negative offsets, non-negative/unknown-side joiners get
   * positive, each side's own magnitude growing by that joiner's 1-based
   * position within its OWN side group, ordered by ascending LEAN
   * MAGNITUDE (naturalLean — the continuous signed distance naturalSide's
   * own Math.sign discards) so the joiner whose real destination sits
   * closest to the centerline gets the innermost lane, lineId only a
   * tie-break when two joiners' magnitudes are exactly equal. A joiner
   * with no recorded side yet (never registered at this trunk before —
   * e.g. a prospective candidate mid-discovery) falls into the
   * non-negative group at lean 0, matching the group most existing tests
   * exercise. This replaces blind index-parity alternation (+s,-s,+2s,...
   * by insertion-sorted order), which put two joiners on OPPOSITE sides of
   * a shared trunk purely because their ids happened to sort that way —
   * confirmed as a real, avoidable crossing between one joiner's own stub
   * and the other's bundled lane. A second, deeper instance of the same
   * bug class was confirmed live once two joiners shared a side: the
   * lineId-only within-group sort put the lane order backwards relative
   * to each joiner's real destination distance, forcing their branch legs
   * to cross after the trunk split — the lean-magnitude sort above closes
   * that gap.
   *
   * Config channel: no implicit centerline owner — every user (member set
   * plus the asking line, sorted) gets a centered offset
   * (i - (n-1)/2) * spacing: n=1 -> 0, n=2 -> ±s/2, n=3 -> -s/0/+s. Sorted
   * by side bucket only (naturalSide, -1/0/+1), lineId the tie-break
   * within a bucket — same within-bucket lexicographic gap as the
   * discovered branch above, confirmed real, but deliberately NOT given
   * the same lean-magnitude fix: a channel's naturalLean is measured
   * against ONLY that one channel's own local centerline, and two channels
   * chained in the same route (e.g. a short local-direction corridor
   * feeding a long force one) can disagree about a shared line's relative
   * order — confirmed via a live regression (see this method's own inline
   * comment below, right above the `users` sort). Left as pure
   * side-then-lineId; a real fix needs chain-wide ordering, the same
   * unsolved class of problem as _mergeCorridors's own documented,
   * deliberately-deferred chain-order limitation.
   *
   * laneIndex is the raw non-negative per-line position (creator 0,
   * joiners 1,2,... / users 0,1,2,...) consumed by
   * _pushBundledApproachLegs's nudge-distance formula, which needs a
   * distinct, never-negative value per line (a centered ± offset can point
   * backward relative to a leg's travel direction, and two lines' centered
   * offsets can share a magnitude). For a discovered trunk it's now
   * derived from the same side-grouped order the offset itself uses
   * (negative-side group first, then non-negative), not raw lexicographic
   * order — still just a distinct positive integer per line, direction
   * itself is carried entirely by offset's sign.
   * @param {object} corridor - channel or discovered-trunk object (id is what's resolved against the live registry)
   * @param {string} lineId
   * @returns {{ laneIndex: number, laneCount: number, offset: number }}
   * @private
   */
  /**
   * Chain-Aware Corridor Lane Consistency, Phase 2. Combines two checks:
   *
   * 1. Direct groundedness — `row`'s own recorded naturalLean magnitude
   *    for a member is safe to compare against another member's ONLY when
   *    it's that member's own chain's canonical anchor (see
   *    _chainSideAssignment's own `grounded` field, persisted on the
   *    member tuple by _mergeOrRegisterTrunk) — otherwise the magnitude
   *    was carried over (sign-transformed) from a DIFFERENT corridor's
   *    local frame, with no principled meaning as a distance at `row`.
   *    This alone catches a case the ORIGINAL same-side safety check
   *    (below) could not: line A ungrounded here because ITS OWN canonical
   *    anchor is some corridor line B never touches at all — no SHARED
   *    other corridor exists for a co-occurrence check to find, yet A's
   *    magnitude here is still not trustworthy.
   * 2. The ORIGINAL same-side safety check — true when lineA/lineB also
   *    co-occur, as members, in some OTHER registered corridor whose own
   *    flow axis differs from `row`'s (this is the exact confirmed shape
   *    of `kelvin-bundle-crossing.test.js`'s own res=64 regression: two
   *    lines chained through two differently-oriented channels, one
   *    channel's own local lean disagreeing with the other's for the same
   *    pair) — kept as a structural, always-computable floor UNDERNEATH
   *    check 1, specifically because `grounded` (unlike this check) can
   *    only be accurate when a line's registration actually ran through
   *    the real _chainSideAssignment pipeline; a member registered via a
   *    direct `_registerLineSegments` call with no `chainSides` (every
   *    hand-built unit test in this suite that doesn't route through
   *    `computePath`) defaults `grounded` to `true` — correct for a
   *    genuinely single-corridor line, but not a signal check 1 alone can
   *    trust blindly for a pair that visibly co-occurs elsewhere. Confirmed
   *    as a real gap, not a hypothetical: `channel-lane-natural-side.test.js`'s
   *    own dedicated regression test for this exact scenario failed when
   *    check 1 briefly shipped alone.
   *
   * An unregistered member (no tuple yet — the common "this same call is
   * deciding this line's own not-yet-registered offset" case, see
   * leanOf's own comment above) defaults to grounded=true: harmless, since
   * leanOf's own Infinity fallback for that same line already makes the
   * magnitude comparison a no-op via the `||` short-circuit regardless of
   * what this returns.
   * @param {object} row - the corridor currently being tie-broken
   * @param {string} lineA
   * @param {string} lineB
   * @returns {boolean}
   * @private
   */
  _bothGroundedAt(row, lineA, lineB) {
    const groundedOf = (id) => row.members?.get(id)?.[7] ?? true;
    if (!groundedOf(lineA) || !groundedOf(lineB)) return false;
    return this._coOccurringOtherCorridors(row, lineA, lineB).length === 0;
  }

  /**
   * Every OTHER registered corridor (channel or discovered trunk) whose
   * own flow axis differs from `row`'s, that `lineA`/`lineB` both
   * co-occur in as members — a generalization of the retired same-side
   * safety check (see `_bothGroundedAt`'s own docblock) from a boolean
   * into the actual candidate ROWS, for `_pairwiseCrossCorridorOrder`'s
   * own seed-corridor selection to consider.
   * @param {object} row
   * @param {string} lineA
   * @param {string} lineB
   * @returns {object[]}
   * @private
   */
  _coOccurringOtherCorridors(row, lineA, lineB) {
    const result = [];
    for (const t of this._trunks) {
      if (t === row || t.direction === row.direction) continue;
      if (t.members?.has(lineA) && t.members?.has(lineB)) result.push(t);
    }
    return result;
  }

  /**
   * `corridor`'s own STORED groundedness flag for `lineId` ONLY — unlike
   * `_bothGroundedAt`, deliberately WITHOUT that method's own additional
   * co-occurrence floor. That floor exists specifically because `row` (in
   * `_bothGroundedAt`'s usual caller, the same-side tie-break) is always
   * the corridor currently being evaluated, so ITS OWN co-occurrence
   * check is a meaningful, non-circular signal. Reusing `_bothGroundedAt`
   * here instead — to test a CANDIDATE SEED corridor found via
   * `_coOccurringOtherCorridors(row, ...)` — would recursively find `row`
   * ITSELF as a "co-occurring other corridor" relative to the seed (by
   * construction: the seed was only found because it co-occurs with
   * `row`), unconditionally disqualifying every possible seed and making
   * `_pairwiseCrossCorridorOrder` a silent, permanent no-op. This narrower
   * check avoids that trap.
   * @param {object} corridor
   * @param {string} lineId
   * @returns {boolean}
   * @private
   */
  _locallyGrounded(corridor, lineId) {
    return corridor.members?.get(lineId)?.[7] ?? true;
  }

  /**
   * Chain-Aware Corridor Lane Consistency, Phase 2 — resolves same-side
   * order for (lineA, lineB) at `row` when `row` itself is NOT jointly
   * grounded for both (see `_bothGroundedAt`), via a SEED corridor and
   * `pairOrderHandedness` (see that module-level function's own docblock
   * — UNVERIFIED by algebra alone, only trusted here because it's
   * exercised by a dedicated adversarial test suite, constructed the same
   * literal-geometry way this mechanism's own turn-handedness table was,
   * BEFORE this method is ever wired into a live comparator).
   *
   * Seed selection: among every OTHER, differently-oriented corridor
   * lineA/lineB both co-occur in, the seed must be one where BOTH lines
   * are locally grounded (see `_locallyGrounded`) — a corridor where only
   * one (or neither) is grounded has the identical "no principled
   * magnitude" problem this whole mechanism exists to avoid, just moved
   * one corridor over. Requires EXACTLY one such candidate: zero means no
   * defensible seed exists; 2+ is a genuine tie (no way to prefer one
   * over another) — both cases fall through to the caller's own
   * lexicographic fallback, identical to today's behavior.
   * @param {object} row
   * @param {string} lineA
   * @param {string} lineB
   * @returns {number} a comparator-shaped number (<0, >0), or exactly 0
   *   when no resolution is possible (caller falls through to lineId)
   * @private
   */
  _pairwiseCrossCorridorOrder(row, lineA, lineB) {
    const others = this._coOccurringOtherCorridors(row, lineA, lineB);
    const candidates = others.filter(t => this._locallyGrounded(t, lineA) && this._locallyGrounded(t, lineB));
    if (candidates.length !== 1) return 0;
    const seed = candidates[0];
    const leanAtSeed = (id) => seed.members?.get(id)?.[4] ?? Infinity;
    const orderAtSeed = Math.abs(leanAtSeed(lineA)) - Math.abs(leanAtSeed(lineB));
    if (!orderAtSeed || !Number.isFinite(orderAtSeed)) return 0;
    const kOf = (r, id) => r.members?.get(id)?.[6] ?? 0;
    const handedness = pairOrderHandedness(kOf(seed, lineA), kOf(row, lineA), kOf(seed, lineB), kOf(row, lineB));
    if (!handedness) return 0;
    return orderAtSeed * handedness;
  }

  /**
   * Same-side within-bucket comparator value for (lineA, lineB) at `row`:
   * real geometric magnitude when it's safe to trust
   * (`_bothGroundedAt`), the seed-propagated pairwise order when it's
   * not AND this is the only pair in play (`_pairwiseCrossCorridorOrder`,
   * gated by `groupSize`), lexicographic order as the final, always-safe
   * fallback otherwise. Shared by both `_trunkLaneAssignment` branches so
   * they read from a single source of truth instead of two independently-
   * maintained copies (see Finding 1 — this pairing drifting out of sync
   * once already is exactly the bug class this consolidation avoids
   * repeating).
   *
   * `groupSize` (the total member count of the SAME-side bucket lineA/
   * lineB both belong to, not `row`'s overall membership) gates the
   * pairwise attempt to EXACTLY 2 — confirmed as a real, necessary
   * restriction, not a hypothetical one: `Array.prototype.sort`'s
   * comparator contract requires a transitive, consistent order across
   * EVERY element being sorted, but `_pairwiseCrossCorridorOrder` resolves
   * each pair independently, often via a DIFFERENT seed corridor per
   * pair — nothing guarantees those independent resolutions compose into
   * one consistent order once 3+ lines share a bucket. Reproduced live:
   * enabling this unconditionally on `kelvin-bundle-crossing.test.js`'s
   * own 4-line bundle (line_3/4/5/6, all same-side at channel_3) produced
   * 6 real crossings — some pairs resolved via one seed, others fell to
   * lexicographic, and the two systems disagreed with each other across
   * the group. For exactly 2 lines, there is only one pair — transitivity
   * across a 3rd, 4th, ... element is vacuous, so the restriction costs
   * nothing there. A genuine fix for the 3+-line case would need a real
   * constraint-satisfaction pass instead of a pairwise comparator, which
   * is out of scope here (see the mechanism's own design notes on
   * Condorcet-cycle-shaped conflicts).
   * @param {object} row
   * @param {string} lineA
   * @param {string} lineB
   * @param {(id:string)=>number} leanOf
   * @param {number} groupSize
   * @returns {number}
   * @private
   */
  _sameSideOrder(row, lineA, lineB, leanOf, groupSize) {
    if (this._bothGroundedAt(row, lineA, lineB)) {
      const magDiff = Math.abs(leanOf(lineA)) - Math.abs(leanOf(lineB));
      if (magDiff) return magDiff;
    } else if (groupSize === 2) {
      const resolved = this._pairwiseCrossCorridorOrder(row, lineA, lineB);
      if (resolved) return resolved;
    }
    return lineA < lineB ? -1 : lineA > lineB ? 1 : 0;
  }

  /**
   * @param {object} corridor
   * @param {string} lineId
   * @param {Map<string, {side:number, lean:number, offsetRel:number, k:number, grounded:boolean}>|null} [chainSideHint]
   */
  _trunkLaneAssignment(corridor, lineId, chainSideHint = null) {
    // Always read the LIVE registry row — corridor may be a stale spread
    // copy (see _discoverTrunkCandidates) or a bare config-channel object
    // (every channel has a same-id trunk row seeded at construction).
    const row = this._trunks.find(t => t.id === corridor.id) ?? corridor;
    const spacing = Number(corridor.line_spacing ?? row.line_spacing ?? this._trunkLineSpacing) || 0;
    const ids = new Set(row.members?.keys());
    ids.add(lineId);
    // Chain-Aware Corridor Lane Consistency, Phase 1: this row's own entry
    // in the ASKING line's chainSideHint (if any — see
    // _chainSideAssignment), consulted ONLY for `lineId` itself, never for
    // any other member read through sideOf/leanOf below. A real, computed
    // hint is preferred outright over whatever this line's own registered
    // entry (or lack of one) says — it reflects this SAME pass's actual
    // chain-consistent geometry, which can legitimately disagree with a
    // stale prior-pass registration or with the line's own not-yet-
    // registered state.
    const hint = chainSideHint?.get(row.id) ?? null;
    // Hoisted so the config-channel branch below can share both — see
    // that branch's own comment for why it needs them too. leanOf is the
    // continuous signed lean sideOf's Math.sign discards, used only as a
    // within-side-bucket ordering key (never to decide bucket membership
    // itself — that stays sideOf's discrete -1/0/+1, matching the change-
    // detection gate in _mergeOrRegisterTrunk).
    const sideOf = (id) => (id === lineId && hint) ? hint.side : (row.members?.get(id)?.[2] ?? 0);
    // The ASKING line itself is frequently not registered yet (this same
    // call is what decides the offset that _pushBundledApproachLegs then
    // uses to build the very leg _mergeOrRegisterTrunk later reads back —
    // a chicken-and-egg gap for exactly one line per pass). Falling back
    // to 0 here was confirmed live to be actively harmful, not just
    // "unknown, sort neutrally": 0 is the SMALLEST possible magnitude, so
    // an unregistered line unconditionally beat every already-registered
    // (real, nonzero) lean for the innermost lane — then lost it again the
    // very next pass once its own real lean registered, a genuine
    // reorder-then-revert oscillation that cost an extra convergence pass
    // (caught live by convergence.test.js's steady-state-is-all-cache-hits
    // assertion). Infinity instead sorts an unregistered line to the
    // OUTSIDE of every already-known lean, deferring its real placement
    // until it has one. A chain hint is exempt from this fallback — it's a
    // genuine, already-computed geometric fact (not a placeholder for
    // "unknown yet"), so it's used directly even when small. Below,
    // `(Math.abs(leanOf(a)) - Math.abs(leanOf(b))) || tiebreak` relies on
    // `||` treating both an exact-0 difference (a real tie) AND a NaN
    // difference (Infinity - Infinity, both sides unknown) as falsy,
    // falling through to the lineId tiebreak either way — no separate
    // equality branch needed.
    const leanOf = (id) => (id === lineId && hint) ? hint.lean : (row.members?.get(id)?.[4] ?? Infinity);
    if (row.origin === 'discovered') {
      // The creator's own natural side — same "which side of the
      // centerline does this line's true, un-bundled geometry lean
      // toward" computation already applied to every joiner
      // (_mergeOrRegisterTrunk), but never previously consulted: the
      // creator always held the centerline (offset 0) regardless of its
      // own lean, since its own rendered path can't be moved by lane
      // bookkeeping after the fact. Stored on every row for exactly this
      // future use (see _mergeOrRegisterTrunk's own comment on the
      // creator's members entry).
      const creatorSide = sideOf(row.sourceLineId);
      ids.delete(row.sourceLineId);
      if (!ids.has(lineId) || !spacing) return { laneIndex: 0, laneCount: ids.size + 1, offset: 0 };
      // Ascending |lean| within a group (see leanCmp above): the joiner
      // whose real destination leans least far from the centerline gets
      // the smallest magnitude (innermost lane); lineId is only consulted
      // when two joiners' own lean magnitudes are exactly equal (e.g.
      // neither has registered real geometry yet — the common case every
      // pre-existing test in this suite exercises).
      //
      // Chain-Aware Corridor Lane Consistency, Phase 2 (Finding 1): this
      // magnitude comparison used to run completely unconditionally here —
      // unlike the config-channel branch below, which already gated its
      // own equivalent comparison behind a safety check. Confirmed as a
      // real, PRE-EXISTING gap (not introduced by anything in this
      // mechanism): a discovered trunk's own same-side tie-break could
      // silently disagree with a differently-oriented chained corridor's
      // own local lean for the same pair, the identical res=64 regression
      // shape the config-channel branch's own check was built to prevent,
      // just never guarded here. Gated the same way now — see
      // _bothGroundedAt's own docblock.
      const negatives = [...ids].filter(id => sideOf(id) < 0);
      const positives = [...ids].filter(id => sideOf(id) >= 0);
      negatives.sort((a, b) => this._sameSideOrder(row, a, b, leanOf, negatives.length));
      positives.sort((a, b) => this._sameSideOrder(row, a, b, leanOf, positives.length));
      const laneCount = negatives.length + positives.length + 1;
      const negIdx = negatives.indexOf(lineId);
      const inNegativeGroup = negIdx >= 0;
      const withinGroupIdx = inNegativeGroup ? negIdx : positives.indexOf(lineId);
      const offset = (inNegativeGroup ? -1 : 1) * spacing * (withinGroupIdx + 1);
      // laneIndex's own group ORDER (not the offset itself, and not
      // either group's own internal ordering) now favors whichever side
      // the creator itself naturally leans toward — its own rendered
      // path can't move, but a joiner sharing that same lean is at least
      // as geometrically "expected" here as one on the opposite side, so
      // it gets the smaller laneIndex (consumed only by
      // _pushBundledApproachLegs's nudge-distance formula as a distinct
      // positive integer per line). Defaults to the original
      // negatives-first order (unchanged) whenever the creator has no
      // recorded lean (side 0) — only a STRICTLY positive creator side
      // flips the order, so a trunk whose creator has no clear
      // preference behaves exactly as before this change.
      const ordered = creatorSide > 0 ? [...positives, ...negatives] : [...negatives, ...positives];
      return { laneIndex: ordered.indexOf(lineId) + 1, laneCount, offset };
    }
    // A config channel has no privileged "creator" holding the centerline
    // — every referencing line is a symmetric joiner — so unlike the
    // discovered branch above there's no group-order flip to consider.
    // Still, pure lineId lexicographic order ignores the exact same
    // naturalSide data _mergeOrRegisterTrunk already records for these
    // members (see that method's own comment: built specifically to stop
    // two joiners landing on opposite sides purely because of how their
    // ids happened to sort). Sort by naturalSide first (-1/0/+1 — a
    // Math.sign result, never a continuous magnitude, so this is a 3-bucket
    // grouping, not a fine sort), lineId only as a tie-break when sides
    // are exactly equal — the common case for a line that hasn't
    // registered real geometry yet (0, same as before) or two lines that
    // both sit dead-center on the channel's own flow axis.
    //
    // A same-side WITHIN-bucket lexicographic fallback gap exists here
    // too, identical in shape to the discovered branch's own fix above —
    // audited and confirmed real (see project memory), and genuinely
    // frustrating from a user's perspective: which of two same-side lines
    // gets the inner lane depended on which line ID happened to sort
    // first, with no connection to either line's own actual geometry.
    //
    // A first attempt gave this branch the SAME unconditional leanOf-
    // magnitude tie-break the discovered branch above already uses, and
    // reproduced a live regression (kelvin-bundle-crossing.test.js's
    // resolution-sweep test, res=64): two lines chained through TWO
    // channels (a long force channel_2, a short local-direction "auto"
    // channel_3) had naturalLean disagree on relative order between the
    // two — channel_3's own LOCAL centerline is only meaningful to that one
    // short corridor, so a line's lean there can legitimately differ from
    // its lean against a different, differently-oriented chained channel.
    // The old pure-lineId order, for all its blindness, is at least the
    // SAME across every channel a line touches (a lineId doesn't change
    // per-corridor) — an UNCONDITIONAL per-channel-local geometric signal
    // traded a single-channel same-side bug for a cross-channel chain-
    // consistency one, the same class of problem as _mergeCorridors's own
    // documented chain-order limitation.
    //
    // Actual fix: use the geometric (leanOf-magnitude) tie-break, but only
    // when it's provably safe to — i.e. only when `row` is genuinely each
    // line's own GROUNDED corridor (its chain's own canonical anchor —
    // see _bothGroundedAt's own docblock, which supersedes an earlier,
    // narrower co-occurrence PROXY for this same question). When it's
    // not — a differently-oriented chained corridor's own local lean could
    // legitimately disagree with this one's — try the seed-propagated
    // pairwise order instead (_pairwiseCrossCorridorOrder), lexicographic
    // order (safe, if unhelpful) only as the final fallback when that
    // resolves nothing either. When both lines are grounded here — the
    // common case, and the ENTIRE case for a line only ever touching one
    // channel — there is no other corridor for this signal to possibly
    // disagree with, so geometry is unconditionally safe to use instead of
    // an arbitrary lineId comparison. See _sameSideOrder's own docblock.
    // Same-side bucket sizes, precomputed once — _sameSideOrder needs the
    // SAME-side group's own member count (never `ids`' overall size) to
    // know whether a pairwise resolution is even well-defined for a given
    // pair (see that method's own `groupSize` docblock).
    const sideCounts = new Map();
    for (const id of ids) sideCounts.set(sideOf(id), (sideCounts.get(sideOf(id)) || 0) + 1);
    const users = [...ids].sort((a, b) => {
      const sideDiff = sideOf(a) - sideOf(b);
      if (sideDiff) return sideDiff;
      return this._sameSideOrder(row, a, b, leanOf, sideCounts.get(sideOf(a)));
    });
    const i = users.indexOf(lineId);
    const n = users.length;
    return { laneIndex: i, laneCount: n, offset: spacing ? (i - (n - 1) / 2) * spacing : 0 };
  }

  /**
   * Removes this line's own contribution from every trunk it's a member of.
   * NOT part of the routine per-recompute flow — _registerLineSegments now
   * diffs trunk membership in place (update matching entries, drop only
   * stale ones), so nothing purges before re-registration anymore (a
   * purge-then-recreate cycle unconditionally looks like a change, which
   * defeats discovery-loop convergence — the "shell row" bug class, see
   * _registerLineSegments). Kept as a standalone primitive for cases that
   * genuinely want a full clear (e.g. a line removed from the MSD
   * entirely), mirroring _purgeCrossingsForLine.
   *
   * A row is NEVER deleted here, even when its last member is removed —
   * an emptied discovered row keeps its bounds untouched (shell row, not a
   * real geometry change) so its original owner re-registering the same
   * geometry finds it again via the normal geometric match and reports no
   * change. A truly-abandoned shell just lingers — harmless, since a
   * members.size===0 discovered row is skipped by _discoverTrunkCandidates
   * and reactivates the instant its owner (or anyone matching) registers
   * into it again.
   * @param {string} lineId
   * @returns {boolean} whether anything changed (membership counts as a
   *   change even when bounds don't move — lane assignment derives from
   *   membership, see _trunkLaneAssignment)
   * @private
   */
  _purgeTrunksForLine(lineId) {
    let changed = false;
    for (const t of this._trunks) {
      if (!t.members?.has(lineId)) continue;
      t.members.delete(lineId);
      changed = true;
      // A channel trunk still has a meaningful, deterministic bounds to
      // fall back to at zero members (its own configured span) — always
      // safe/idempotent to recompute. A discovered trunk has no such
      // fallback; leave its bounds exactly as they were (shell row) rather
      // than trying to compute a bounds-of-nothing.
      if (t.origin === 'discovered' && t.members.size === 0) continue;
      this._recomputeTrunkBounds(t);
    }
    return changed;
  }

  /**
   * Recomputes a trunk's flow-axis bounds as the union of every current
   * member's own sub-span (plus, for a channel-seeded trunk, its original
   * configured bounds — a channel never shrinks below what it was
   * authored as, even once every joining line has been purged).
   *
   * For a DISCOVERED trunk, additionally recomputes the cross-axis band as
   * a pure function of the current joiner count, symmetric around the
   * creator's own centerline (crossCenter): half-width grows by one
   * line_spacing per side-pair of joiners (the alternating ± lane scheme in
   * _trunkLaneAssignment), so a joiner's through-leg at ±k·spacing always
   * measures as "inside" the band (_corridorDelta) once joined. Symmetric
   * growth keeps the band's center — what trunk matching and discovery
   * proximity test against — pinned to the creator's path regardless of
   * how many lines join. Channel-origin trunks keep their authored
   * cross-axis bounds untouched.
   * @param {object} trunk
   * @returns {boolean} whether the trunk's bounds actually changed
   * @private
   */
  _recomputeTrunkBounds(trunk) {
    const horizontal = trunk.direction === 'horizontal';
    let lo = trunk.origin === 'channel' ? (horizontal ? trunk._baseX1 : trunk._baseY1) : Infinity;
    let hi = trunk.origin === 'channel' ? (horizontal ? trunk._baseX2 : trunk._baseY2) : -Infinity;
    for (const span of trunk.members.values()) {
      lo = Math.min(lo, span[0]);
      hi = Math.max(hi, span[1]);
    }
    let changed = horizontal ? (trunk.x1 !== lo || trunk.x2 !== hi) : (trunk.y1 !== lo || trunk.y2 !== hi);
    if (horizontal) { trunk.x1 = lo; trunk.x2 = hi; } else { trunk.y1 = lo; trunk.y2 = hi; }
    if (trunk.origin === 'discovered' && Number.isFinite(trunk.crossCenter)) {
      const half = this._trunkBandHalfWidth(trunk, null);
      const cLo = trunk.crossCenter - half;
      const cHi = trunk.crossCenter + half;
      if (horizontal) {
        if (trunk.y1 !== cLo || trunk.y2 !== cHi) { trunk.y1 = cLo; trunk.y2 = cHi; changed = true; }
      } else {
        if (trunk.x1 !== cLo || trunk.x2 !== cHi) { trunk.x1 = cLo; trunk.x2 = cHi; changed = true; }
      }
    }
    return changed;
  }

  /**
   * Cross-axis half-width of a discovered trunk's band for a given member
   * set — spacing/2 (the creator's own lane) plus one spacing per member of
   * whichever NATURAL-SIDE group (see _mergeOrRegisterTrunk/
   * _trunkLaneAssignment) is larger, matching _trunkLaneAssignment's own
   * side-grouped offsets so every assigned lane's through-leg midpoint
   * falls inside the band. Sizing by the LARGER group (not
   * `ceil(joiners/2)`, which assumed joiners always split evenly across
   * both sides — true only for the old lineId-alternation scheme) is
   * load-bearing: confirmed as a real bug when two joiners both happened
   * to share the same natural side, needing a real half-width of
   * `spacing/2 + spacing*2`, while the old formula only ever budgeted
   * `spacing/2 + spacing*1` — the resulting band clamp forced one joiner's
   * real (`_trunkLaneAssignment`-computed) offset back inside the
   * too-narrow band, producing an unnecessary correction leg with no
   * directional guarantee, i.e. exactly the reversal-causing shape this
   * whole area of the router exists to prevent.
   * `extraLineId` (may be null) is counted as a prospective joiner if it
   * isn't already a member — used by _discoverTrunkCandidates to size a
   * candidate's band as if the asking line had already joined; without
   * that, a first joiner's own through-leg at ±spacing would measure
   * "outside" the not-yet-widened band, never earn the prefer reward, and
   * the join could never win the cost comparison (a deadlock: the band
   * only widens on join, but the join needs the widened band to be
   * chosen). A prospective (not-yet-registered) extraLineId has no
   * recorded side yet, so — matching _trunkLaneAssignment's own fallback —
   * it's sized as a worst-case addition to the non-negative group.
   * @param {object} trunk
   * @param {string|null} extraLineId
   * @returns {number}
   * @private
   */
  _trunkBandHalfWidth(trunk, extraLineId) {
    const spacing = trunk.line_spacing || this._trunkLineSpacing;
    let negCount = 0, posCount = 0;
    for (const [id, span] of trunk.members?.entries() ?? []) {
      if (id === trunk.sourceLineId) continue;
      if ((span?.[2] ?? 0) < 0) negCount++; else posCount++;
    }
    if (extraLineId && extraLineId !== trunk.sourceLineId && !trunk.members?.has(extraLineId)) {
      posCount++; // unknown side -> non-negative group, same fallback as _trunkLaneAssignment
    }
    return spacing / 2 + spacing * Math.max(negCount, posCount);
  }

  /**
   * Removes every crossing-avoidance entry this line previously registered,
   * unconditionally. NOT part of the routine per-recompute flow (see
   * _registerLineSegments's targeted diff instead) — kept as a standalone
   * primitive for cases that genuinely want a full clear (e.g. a line
   * removed from the MSD entirely).
   * @param {string} lineId
   * @returns {boolean} whether any entry was actually removed
   * @private
   */
  _purgeCrossingsForLine(lineId) {
    const before = this._crossings.length;
    this._crossings = this._crossings.filter(c => c.lineId !== lineId);
    return this._crossings.length !== before;
  }

  /**
   * Scans a finished route's points ONCE for straight (axis-aligned) runs
   * and registers each into every applicable per-line registry — trunks
   * (bundling, gated by _trunkMinLength) and crossings (avoidance, gated by
   * the much smaller _crossingMinLength, since even a short stub leg must
   * still be avoidable). One _compactPolyline call, one shared runIndex,
   * one _registryVersion bump if anything actually changed. Must run on
   * the pre-smoothing polyline — _applySmoothing replaces pts with curved
   * points, which would poison both registries with non-axis-aligned
   * "segments."
   *
   * BOTH registries use the same diff-in-place discipline (no purge before
   * the scan): matching entries are updated in place (identical geometry
   * reports changed=false), and only entries this scan did NOT touch are
   * dropped afterward (genuinely stale leftovers from a shape change). A
   * purge-then-recreate cycle would unconditionally look like a change on
   * every recompute, permanently defeating the "steady state = no version
   * bump = cache hits" property the discovery loop's bounded cost depends
   * on — the same failure class fixed three separate times in this
   * subsystem (trunk shell rows, blanket crossing purges, and the stateful
   * lane map replaced by _trunkLaneAssignment).
   *
   * Trunk MEMBERSHIP changes (a line joining or leaving a row) always
   * count as registry changes, even when the row's bounds don't move —
   * lane assignment and lane count are derived from membership
   * (_trunkLaneAssignment), so other bundled lines must be re-examined
   * whenever the member set shifts.
   * @param {string} lineId
   * @param {number[][]} pts
   * @param {number[]|null} [rawA] - the line's true, un-stubbed start anchor
   *   (req.a) — used only to derive each trunk contribution's natural
   *   side (see _mergeOrRegisterTrunk), never for span/geometry.
   * @param {number[]|null} [rawB] - the line's true, un-stubbed end/attach
   *   point (req.b), same purpose as rawA.
   * @param {Array<{index:number,radius:number}>|null} [cornerRadii] - this
   *   line's own resolved corner radii, straight from
   *   `_applyCornerRounding`'s result (indexed against the RAW, pre-
   *   compaction `pts` — see that function's own `cornerRadii[i-1]` usage).
   *   Used to register how far each crossing segment's real occupied span
   *   recedes from its sharp endpoints, so OTHER lines' own corner-rounding
   *   clearance checks (`_distanceToNearestOtherLineSegment`) see the
   *   actual rendered shape, not the pre-rounding sharp corner. `null`
   *   (no rounding applied — bevel, sharp corners, or radius 0) registers
   *   every trim as 0, identical to today's behavior.
   * @param {Map<string, {side:number, lean:number, offsetRel:number, k:number, grounded:boolean}>|null} [chainSides] -
   *   this line's own _chainSideAssignment result, straight from
   *   `result.meta.chainSides` (Chain-Aware Corridor Lane Consistency,
   *   Phase 1/2) — forwarded verbatim to every `_mergeOrRegisterTrunk`
   *   call this scan makes, so a line's REGISTERED natural side matches
   *   what its RENDERED route actually used. `null` (no corridor chain,
   *   or a route strategy that never builds one) preserves today's exact
   *   behavior.
   * @returns {boolean} whether this scan made lineId a brand-new member of
   *   a trunk it doesn't own (see _mergeOrRegisterTrunk's foreignJoinFlag
   *   comment) — computePath uses this to skip caching, so the next pass
   *   gets a genuine chance to route through the newly-eligible trunk
   *   instead of looking like an already-stable cache hit forever.
   * @private
   */
  _registerLineSegments(lineId, pts, rawA = null, rawB = null, width = 0, cornerRadii = null, chainSides = null) {
    // Corner-index lookup by COORDINATE (not array position): this
    // function's own _compactPolyline call below drops collinear points
    // that _applyCornerRounding's cornerRadii array still assigned an
    // index to (it iterates the RAW pts directly, never compacts — see its
    // own comment), so the two arrays' indices don't align. Every point
    // that DOES survive compaction is a genuine subset of the raw pts at
    // the identical coordinate, so a coordinate-keyed map reconciles them
    // without needing the two functions to agree on indexing. A run's true
    // start/end anchor points are correctly absent from this map (they're
    // never corners), naturally defaulting a real endpoint's trim to 0.
    let changed = false;
    const radiusAt = new Map();
    // Per-corner turn shape + resolved radius, coordinate-keyed like
    // radiusAt above — feeds _mergeOrRegisterTrunk's cornerInfo so a
    // bundle-mate's ALREADY-RESOLVED corner can later be read back by
    // _matchedTrunkCorner/_matchedSiblingArcs for exact (not proxy)
    // arc-vs-arc clearance against a sibling turning the same way at the
    // same trunk-exit. vInUnit/vOutUnit (not just their difference,
    // offsetDir) are stored because two distinct turn shapes can share the
    // same offsetDir while sweeping in opposite rotational senses (cross
    // product sign differs) — see _matchedSiblingArcs' own comment.
    const cornerGeomAt = new Map();
    if (cornerRadii) {
      for (let i = 1; i < pts.length - 1; i++) {
        const c = cornerRadii[i - 1];
        if (c && c.radius > 0) {
          const key = `${pts[i][0]},${pts[i][1]}`;
          radiusAt.set(key, c.radius);
          const pPrev = pts[i - 1], pCur = pts[i], pNext = pts[i + 1];
          const vIn = [pCur[0] - pPrev[0], pCur[1] - pPrev[1]];
          const vOut = [pNext[0] - pCur[0], pNext[1] - pCur[1]];
          const lenIn = Math.hypot(vIn[0], vIn[1]);
          const lenOut = Math.hypot(vOut[0], vOut[1]);
          if (lenIn > 0 && lenOut > 0) {
            cornerGeomAt.set(key, {
              radius: c.radius,
              p: [pCur[0], pCur[1]],
              vInUnit: [vIn[0] / lenIn, vIn[1] / lenIn],
              vOutUnit: [vOut[0] / lenOut, vOut[1] / lenOut],
              width
            });
          }
        }
      }
    }
    // every resolved corner, for any other line's exact corner clearance
    // (_arcClearanceToOthers), not only trunk members'
    this._cornerArcs.set(lineId, [...cornerGeomAt.values()]);
    // Compact collinear runs first — a straight route commonly has interior
    // points that aren't real corners at all (e.g. both ends of a stub
    // splice happening to continue in the same direction the inner path
    // already travels), and scanning raw consecutive pairs would register
    // each such sub-run as its own separate, artificially-short entry
    // instead of the one real straight run they together represent. Same
    // helper _computeCorridorRouted's own leg concatenation already relies
    // on for this exact purpose.
    const compacted = this._compactPolyline(pts);
    let runIndex = 0;
    // Tracks which of this line's crossing ids this scan actually produced,
    // and which trunk rows this scan claimed a member span in — see the
    // diff-in-place discipline in the docblock above.
    const touchedCrossingIds = this._crossingAvoidEnabled ? new Set() : null;
    // Membership scanning runs whenever there are rows to match — even with
    // trunk_bundling_enabled:false, config channels are seeded rows whose
    // lane assignment derives from membership (_trunkLaneAssignment), so
    // lines routing through a channel must still register into it. The
    // toggle only disables CREATING new discovered rows (spontaneous
    // bundling) — see _mergeOrRegisterTrunk's create gate.
    const touchedTrunks = (this._trunkBundlingEnabled || this._trunks.length) ? new Set() : null;
    // See _mergeOrRegisterTrunk's comment on foreignJoinFlag: set when this
    // scan makes this line a brand-new member of a row it doesn't own,
    // so computePath knows not to cache this call's result.
    const foreignJoinFlag = { joined: false };
    // Trunk-match candidates are deferred (see the length-ordered pass
    // below) rather than matched immediately in positional order — crossing
    // registration has no such ordering concern (every qualifying run gets
    // its own independent entry, never competes with a sibling run for the
    // same slot) and stays exactly as before.
    /** @type {Array<{idx: number, a: number[], b: number[], horizontal: boolean, length: number, cornerInfo: object|null}> | null} */
    const trunkCandidates = touchedTrunks ? [] : null;
    for (let i = 1; i < compacted.length; i++) {
      const a = compacted[i - 1], b = compacted[i];
      const horizontal = a[1] === b[1];
      const vertical = a[0] === b[0];
      if (!horizontal && !vertical) continue; // shouldn't happen pre-smoothing; guard anyway
      const idx = runIndex++;
      const length = horizontal ? Math.abs(b[0] - a[0]) : Math.abs(b[1] - a[1]);
      if (trunkCandidates && length >= this._trunkMinLength) {
        // Same aIsLo convention as the crossing-registration branch below
        // (independently recomputed here — this branch runs regardless of
        // _crossingAvoidEnabled, so it can't share that branch's local),
        // mapping each end to whichever of lo/hi cornerGeomAt lookup
        // matches its own coordinate.
        const aIsLoTrunk = horizontal ? a[0] <= b[0] : a[1] <= b[1];
        const geomA = cornerGeomAt.get(`${a[0]},${a[1]}`) || null;
        const geomB = cornerGeomAt.get(`${b[0]},${b[1]}`) || null;
        const cornerInfo = (geomA || geomB)
          ? { lo: aIsLoTrunk ? geomA : geomB, hi: aIsLoTrunk ? geomB : geomA }
          : null;
        trunkCandidates.push({ idx, a, b, horizontal, length, cornerInfo });
      }
      // touchedCrossingIds is non-null exactly when _crossingAvoidEnabled (set above).
      if (touchedCrossingIds && length >= this._crossingMinLength) {
        touchedCrossingIds.add(`cross:${lineId}:${idx}`);
        // trimLo/trimHi are keyed to the NORMALIZED x1/y1 (low) and x2/y2
        // (high) ends _registerCrossingSegment stores — not run-traversal
        // order, which can go either direction — so map whichever of a/b
        // is the lower coordinate to trimLo regardless of travel direction.
        const aIsLo = horizontal ? a[0] <= b[0] : a[1] <= b[1];
        const trimA = radiusAt.get(`${a[0]},${a[1]}`) || 0;
        const trimB = radiusAt.get(`${b[0]},${b[1]}`) || 0;
        const trimLo = aIsLo ? trimA : trimB;
        const trimHi = aIsLo ? trimB : trimA;
        if (this._registerCrossingSegment(lineId, idx, a, b, horizontal, width, trimLo, trimHi)) changed = true;
      }
    }
    // Match LONGEST run first, not positional (flow-position) order. A
    // short, purely-artifactual leg (e.g. a corridor-approach nudge —
    // internal to how the route was constructed, never meant to represent
    // an independent trunk-riding contribution) can coincidentally sit
    // within trunk_proximity of an existing trunk's own centerline, exactly
    // like a genuine trunk-riding run would. Processed in positional order,
    // whichever run comes first claims the match via touchedTrunks — if
    // that's the short artifactual one, the REAL, much longer trunk-riding
    // run (processed later) finds the trunk already claimed and spawns its
    // own spurious new one instead. Confirmed as a real, PRE-EXISTING bug,
    // not introduced by any single change this session: reproduced with an
    // already-shipped, entirely natural corridorOffset!=0 corridor join, no
    // grace-zone/taper changes involved. Run length is a strictly better
    // signal of "this line genuinely rides this trunk" than "whichever run
    // happened to come first in the polyline" — this is the only thing
    // that changes; _mergeOrRegisterTrunk itself, crossing registration,
    // and ID assignment (idx stays tied to positional order) are untouched.
    if (trunkCandidates) {
      trunkCandidates.sort((x, y) => y.length - x.length);
      for (const c of trunkCandidates) {
        if (this._mergeOrRegisterTrunk(lineId, c.idx, c.a, c.b, c.horizontal, touchedTrunks, foreignJoinFlag, rawA, rawB, c.cornerInfo, chainSides)) changed = true;
      }
    }
    // Post-scan membership diff: this line leaves any trunk row the scan
    // didn't re-claim (its shape moved away from that row). Rows are never
    // deleted — see _purgeTrunksForLine's shell-row comment.
    if (touchedTrunks) {
      for (const t of this._trunks) {
        if (!t.members?.has(lineId) || touchedTrunks.has(t)) continue;
        t.members.delete(lineId);
        changed = true;
        if (t.origin === 'discovered' && t.members.size === 0) continue;
        this._recomputeTrunkBounds(t);
      }
    }
    if (touchedCrossingIds) {
      for (let i = this._crossings.length - 1; i >= 0; i--) {
        const c = this._crossings[i];
        if (c.lineId === lineId && !touchedCrossingIds.has(c.id)) {
          this._crossings.splice(i, 1);
          changed = true;
        }
      }
    }
    if (changed) this._registryVersion++;
    return foreignJoinFlag.joined;
  }

  /**
   * Registers one straight run as a crossing-avoidance occupancy entry.
   * Pure per-line bookkeeping — no merging with other lines' entries (that
   * would only matter for bundling, a different concern handled by
   * _mergeOrRegisterTrunk). id is a pure function of (lineId, runIndex),
   * same rationale as a trunk's id: re-registering unchanged geometry is a
   * true no-op, and changed geometry can't leak a stale entry under an old
   * id (see _registerLineSegments's post-scan diff, which removes stale
   * leftover ids without ever deleting-then-recreating an unchanged one).
   * @param {string} lineId
   * @param {number} runIndex
   * @param {number[]} a
   * @param {number[]} b
   * @param {boolean} horizontal
   * @param {number} [width] - the line's own rendered stroke width, for
   *   _distanceToNearestOtherLineSegment's stroke-width-aware margin
   * @param {number} [trimLo] - how far this segment's REAL occupied span is
   *   shorter at its x1/y1 (low-coordinate) end, because that end sits at
   *   this line's own rounded corner whose arc has already curved away —
   *   see _registerLineSegments' own radiusAt map. 0 means that end is a
   *   true anchor/attach point, or the corner there wasn't rounded.
   * @param {number} [trimHi] - same, for the x2/y2 (high-coordinate) end.
   * @returns {boolean} whether a new entry was created or an existing one's span actually changed
   * @private
   */
  _registerCrossingSegment(lineId, runIndex, a, b, horizontal, width = 0, trimLo = 0, trimHi = 0) {
    const id = `cross:${lineId}:${runIndex}`;
    const x1 = Math.min(a[0], b[0]), x2 = Math.max(a[0], b[0]);
    const y1 = Math.min(a[1], b[1]), y2 = Math.max(a[1], b[1]);
    const existing = this._crossings.find(c => c.id === id);
    if (existing) {
      // A width- or trim-only change (e.g. a live style edit, or a
      // neighbor's corner-rounding update growing this line's own trim on
      // re-registration) still needs corner-rounding elsewhere to
      // re-evaluate its own clearance against this segment, so it counts
      // as a real change too — this is what lets the existing discovery
      // loop converge on trims exactly the way it already converges on
      // width, with no new plumbing.
      const changed = existing.x1 !== x1 || existing.y1 !== y1 || existing.x2 !== x2 || existing.y2 !== y2 ||
        existing.width !== width || existing.trimLo !== trimLo || existing.trimHi !== trimHi;
      existing.x1 = x1; existing.y1 = y1; existing.x2 = x2; existing.y2 = y2; existing.width = width;
      existing.trimLo = trimLo; existing.trimHi = trimHi;
      return changed;
    }
    this._crossings.push({ id, lineId, runIndex, x1, y1, x2, y2, width, trimLo, trimHi, direction: horizontal ? 'horizontal' : 'vertical' });
    return true;
  }

  /**
   * True when two `cornerInfo.lo`/`.hi` entries (see _registerLineSegments'
   * cornerGeomAt) represent the same resolved corner — same radius, same
   * turn shape — used by _mergeOrRegisterTrunk's own "did anything real
   * change" guard so an unchanged corner (the overwhelming common case
   * once a bundle's radii have converged) doesn't spuriously bump
   * _registryVersion forever.
   * @param {{radius:number, vInUnit:number[], vOutUnit:number[]}|null} a
   * @param {{radius:number, vInUnit:number[], vOutUnit:number[]}|null} b
   * @returns {boolean}
   * @private
   */
  _cornerEndEqual(a, b) {
    if (!a && !b) return true;
    if (!a || !b) return false;
    return a.radius === b.radius &&
      a.vInUnit[0] === b.vInUnit[0] && a.vInUnit[1] === b.vInUnit[1] &&
      a.vOutUnit[0] === b.vOutUnit[0] && a.vOutUnit[1] === b.vOutUnit[1];
  }

  /**
   * @param {{lo: object|null, hi: object|null}|null} a
   * @param {{lo: object|null, hi: object|null}|null} b
   * @returns {boolean}
   * @private
   */
  _cornerInfoEqual(a, b) {
    return this._cornerEndEqual(a?.lo, b?.lo) && this._cornerEndEqual(a?.hi, b?.hi);
  }

  /**
   * Extends an existing nearby, same-direction, overlapping trunk's
   * flow-span rather than spawning a coincident duplicate (without this, a
   * force-channel line's own through-leg would register as a SEPARATE
   * trunk sitting right on top of the channel's own pre-seeded one, and
   * two lines merely occupying slightly different lanes of the same shared
   * run would each spawn their own trunk instead of recognizing the one
   * that's already there). The merge test is purely geometric — agnostic
   * to origin — so a line that routes through a channel naturally merges
   * into that channel's own seeded trunk. Otherwise registers a new entry
   * with id `trunk:${lineId}:${runIndex}` — a pure function of
   * (creating lineId, runIndex), never a monotonic counter, so re-
   * registering a line with unchanged geometry is a no-op and re-
   * registering with changed geometry can't leak a stale entry under an
   * old id (see _purgeTrunksForLine, which always runs first).
   *
   * Records this line's contribution in `members` and recomputes the
   * trunk's overall bounds from the full member set (_recomputeTrunkBounds)
   * rather than a raw Math.min/max against the trunk's PREVIOUS bounds —
   * a raw accumulation can never shrink, so a line that's later purged
   * (e.g. the very line that created this trunk, recomputing on its own
   * next turn) would leave every other member's extension permanently
   * stuck in the bounds forever, even after that member itself is gone.
   *
   * A trunk the line is ALREADY a member of is a valid match (its span is
   * updated in place; an identical span reports changed=false) — there is
   * no purge before the scan anymore, so "already a member" is the normal
   * steady-state case, not a conflict. What IS excluded is a trunk this
   * same scan already claimed for a different run of the same line
   * (`touchedTrunks`) — one member span per trunk per line; a second
   * qualifying run registers its own trunk instead. A NEW member always
   * reports changed=true even when the row's bounds don't move, because
   * lane assignment derives from membership (see _registerLineSegments).
   * @param {string} lineId
   * @param {number} runIndex
   * @param {number[]} a
   * @param {number[]} b
   * @param {boolean} horizontal
   * @param {Set<object>|null} touchedTrunks - rows already claimed by this scan; the matched/created row is added
   * @param {{joined: boolean}|null} [foreignJoinFlag] - set to joined:true when this line joins another line's trunk
   * @param {number[]|null} [rawA] - the line's true start anchor
   * @param {number[]|null} [rawB] - the line's true end anchor
   * @param {{lo: object|null, hi: object|null}|null} [cornerInfo] - this run's own
   *   resolved corner geometry at each end (from _registerLineSegments'
   *   cornerGeomAt), stored on the member tuple for _matchedTrunkCorner/
   *   _matchedSiblingArcs to read back later
   * @param {Map<string, {side:number, lean:number, offsetRel:number, k:number, grounded:boolean}>|null} [chainSides] -
   *   this line's own _chainSideAssignment result (Chain-Aware Corridor
   *   Lane Consistency, Phase 1/2), keyed by corridor id — when this run's
   *   matched/created row id has an entry, its propagated `side` overrides
   *   this run's own local Math.sign(naturalLean) for registration (never
   *   naturalLean's MAGNITUDE — see corridorFlowFactor's own docblock),
   *   and its `offsetRel`/`k` are persisted on the member tuple so a
   *   same-side tie-break between two DIFFERENT lines can later tell
   *   whether either one's naturalSide here came from real local geometry
   *   or from propagation. `null` (the common case: no multi-corridor
   *   chain, or this run isn't part of one) preserves today's exact
   *   behavior.
   * @returns {boolean} whether membership or bounds actually changed
   * @private
   */
  _mergeOrRegisterTrunk(lineId, runIndex, a, b, horizontal, touchedTrunks = null, foreignJoinFlag = null, rawA = null, rawB = null, cornerInfo = null, chainSides = null) {
    const flow = horizontal ? 0 : 1;
    const cross = horizontal ? 1 : 0;
    const flowLo = Math.min(a[flow], b[flow]);
    const flowHi = Math.max(a[flow], b[flow]);
    const crossCoord = a[cross]; // a[cross] === b[cross] by construction (axis-aligned)

    const existing = this._trunks.find(t => {
      if (t.direction !== (horizontal ? 'horizontal' : 'vertical')) return false;
      if (touchedTrunks?.has(t)) return false;
      const tCrossCenter = t.crossCenter ?? (horizontal ? (t.y1 + t.y2) / 2 : (t.x1 + t.x2) / 2);
      if (Math.abs(tCrossCenter - crossCoord) > this._trunkProximity) return false;
      const tFlowLo = horizontal ? t.x1 : t.y1;
      const tFlowHi = horizontal ? t.x2 : t.y2;
      return Math.min(flowHi, tFlowHi) - Math.max(flowLo, tFlowLo) >= -this._trunkProximity;
    });
    // Natural side: which side of THIS trunk row's own STABLE centerline
    // (existing.crossCenter when joining a row, or crossCoord itself when
    // creating one — crossCoord IS what becomes the new row's crossCenter,
    // see below) the line's true, un-bundled journey actually leans
    // toward — a pure function of the line's own raw endpoints (never a
    // prior pass's own lane offset, which would just entrench whatever an
    // earlier, possibly-arbitrary pass produced). Deliberately measured
    // against the trunk's centerline, NOT against crossCoord (this
    // specific segment's own registered position) — a joiner already
    // riding an offset lane has crossCoord = crossCenter + itsOwnOffset,
    // and comparing the raw endpoint to ITS OWN already-offset position
    // instead of the shared centerline collapses the signal (confirmed:
    // produced side=0 for every joiner in a test where each line's raw
    // endpoint exactly matched its own registered segment). Used by
    // _trunkLaneAssignment to bias which side a joiner lands on, instead
    // of pure lineId lexicographic order — confirmed as a real bug: two
    // joiners landed on OPPOSITE sides of a shared trunk purely because
    // their ids happened to sort that way, producing an avoidable crossing
    // between one line's own stub and the other's bundled lane. 0 (no
    // lean either way, or raw endpoints unavailable) falls back to the old
    // lexicographic-only behavior for that line — see _trunkLaneAssignment.
    const centerlineForSide = existing
      ? (existing.crossCenter ?? (horizontal ? (existing.y1 + existing.y2) / 2 : (existing.x1 + existing.x2) / 2))
      : crossCoord;
    // Reference point for natural side: whichever raw endpoint (anchor or
    // attach) is closer to actually TOUCHING this run — measured as
    // distance from each raw endpoint to its own nearest run boundary
    // (|rawA[flow]-flowLo| vs |rawB[flow]-flowHi|), not the average of
    // both and not distance-to-the-run's-own-midpoint. _registerLineSegments
    // calls this once per straight run a line's route decomposes into,
    // always passing the same whole-line rawA/rawB regardless of which run
    // is being registered; averaging them ties every run's side to the
    // line's overall start-to-end displacement, which a distant destination
    // can dominate even for a run that's really about the ANCHOR end of the
    // journey. Confirmed as a real bug via a live user report: a line whose
    // anchor sat clearly south of a trunk it was joining right after
    // departure got assigned a NORTH-side lane instead, purely because its
    // own destination lay far enough north to pull the (anchor+attach)/2
    // average across the trunk's centerline — even though this run has
    // nothing to do with the destination yet.
    //
    // An earlier version of this fix compared distance-to-the-run's-own-
    // MIDPOINT instead, with a separate `runSpansMostOfLine` override that
    // defaulted to the anchor unconditionally once the run covered half the
    // line's own total flow span — added because that midpoint comparison
    // degenerates for a long run (both raw endpoints end up similarly close
    // to a distant midpoint, so a few px of happenstance decided it) and,
    // in the one reported case that motivated the override, the anchor
    // happened to be the correct default. Confirmed as a real, DIFFERENT
    // bug once a second live case surfaced where the SAME override picked
    // the wrong endpoint: a line chaining through a discovered trunk whose
    // own run covered ~85% of the line's total flow span had a genuinely
    // FAR, geometrically irrelevant anchor (clear across the viewBox, from
    // a wholly different, perpendicular leg of the route) and a genuinely
    // CLOSE, locally-relevant destination (a few units past the run's own
    // far boundary) — "default to anchor once the run is long" isn't a
    // reliably correct rule; it only happened to match the one case that
    // originally motivated it. Distance-to-OWN-nearest-boundary is what
    // both cases actually need: an endpoint sitting right at (or just past)
    // the run's own edge is genuinely local to this run, however long the
    // run is, and doesn't degenerate the way distance-to-midpoint does —
    // confirmed against both the original motivating case and this new one
    // without needing a separate length-based override at all.
    const refPoint = (rawA && rawB)
      ? (Math.abs(rawA[flow] - flowLo) <= Math.abs(rawB[flow] - flowHi) ? rawA : rawB)
      : (rawA || rawB);
    // Raw signed lean distance, kept alongside its own discretized sign
    // (naturalSide, a bare Math.sign of this same value) — naturalSide
    // alone only tells _trunkLaneAssignment which SIDE-GROUP a joiner
    // belongs to; two joiners sharing a side used to fall back to plain
    // lineId order to break that tie (confirmed as the same bug class as
    // the side-vs-lexicographic fix above, just one level deeper: two
    // same-side joiners landing in the wrong INNER/OUTER lane relative to
    // each other, purely because of their ids). naturalLean is a pure,
    // deterministic function of this line's own fixed raw endpoints and
    // this trunk's stable centerline (crossCenter never moves once a row
    // exists — see _recomputeTrunkBounds), so it reproduces bit-for-bit
    // across passes for an unchanged line, same as flowLo/flowHi below —
    // safe to compare with exact `===` in the change-detection gate.
    const naturalLean = refPoint ? (refPoint[cross] - centerlineForSide) : 0;
    // Chain-Aware Corridor Lane Consistency, Phase 1/2: this run's own
    // matched/created row id (known now — existing.id when joining a row,
    // or the exact same deterministic id this call itself would create
    // below otherwise, see the trunk object's own `id` a few lines down)
    // looked up directly in chainSides. naturalLean itself is left
    // UNCHANGED above (this run's own local value; magnitude never
    // propagates) — only the discretized SIDE is overridden, and only
    // when this run genuinely belongs to a corridor this line's own
    // chain propagation covered. offsetRel/k are 0 whenever there's no
    // entry (the common case), matching every other member's default
    // reading of an absent tuple slot elsewhere in this file (`?? 0`).
    const rowId = existing ? existing.id : `trunk:${lineId}:${runIndex}`;
    const chainEntry = chainSides?.get(rowId) ?? null;
    const naturalSide = chainEntry ? chainEntry.side : Math.sign(naturalLean);
    const offsetRel = chainEntry ? chainEntry.offsetRel : 0;
    const chainK = chainEntry ? chainEntry.k : 0;
    // Phase 2: whether THIS row is genuinely the chain's own canonical
    // anchor for this line (chainEntry.grounded), or trivially true when
    // there's no chain at all (chainEntry null — a single-corridor route,
    // where this row's own naturalLean is by definition the only, real
    // measurement). False only when this row is a chain member whose OWN
    // local naturalLean was overridden/derived from elsewhere — see
    // _bothGroundedAt's own docblock for how this is used.
    const grounded = chainEntry ? chainEntry.grounded : true;
    if (existing) {
      touchedTrunks?.add(existing);
      const prev = existing.members.get(lineId);
      // Re-registering an exactly-unchanged contribution must NOT report a
      // change — otherwise a converged discovery loop would never reach a
      // fixed point (every pass would bump _registryVersion and force
      // every other line to recompute forever, defeating the cap's "stop
      // once nothing changed" exit condition). Natural side is included in
      // the comparison: lane assignment derives from it too
      // (_trunkLaneAssignment), so a changed side is a real change even
      // when the span didn't move. naturalLean is included too — it can
      // change (magnitude shifting) without naturalSide's sign changing,
      // which would otherwise let a stale lean value silently survive a
      // real geometry change and skip _trunkLaneAssignment's within-group
      // reordering. cornerInfo is included too — it can change (a corner's
      // resolved radius tightening/loosening pass over pass, per
      // _matchedSiblingArcs) even while flowLo/flowHi/naturalSide stay
      // fixed, and a matched sibling elsewhere needs to see that update to
      // keep converging. offsetRel/k/grounded are included for the
      // identical reason naturalSide is: a same-side tie-break between two
      // different lines (Phase 2) reads them, so a change there is a real
      // change too, even when nothing else about this run moved.
      if (prev && prev[0] === flowLo && prev[1] === flowHi && (prev[2] ?? 0) === naturalSide &&
        (prev[4] ?? 0) === naturalLean && this._cornerInfoEqual(prev[3], cornerInfo) &&
        (prev[5] ?? 0) === offsetRel && (prev[6] ?? 0) === chainK && (prev[7] ?? true) === grounded) return false;
      const isNewMember = !prev;
      // A line becoming a member of a row it did NOT create happens purely
      // as a side effect of ITS OWN independent geometry coincidentally
      // landing near another line's trunk (_discoverTrunkCandidates' gate
      // — see its own comment on the membership bypass — never offered
      // this row as a routing candidate before now, since membership is
      // exactly what makes it eligible next time). Flagged so computePath
      // can skip caching this call's result: the cache-store key already
      // folds in the _registryVersion bump this same call causes, which
      // would otherwise make the NEXT lookup for this exact line look like
      // a stable cache hit forever, silently hiding the newly-eligible
      // trunk from ever being reconsidered by discovery.
      if (isNewMember && existing.sourceLineId !== lineId && foreignJoinFlag) foreignJoinFlag.joined = true;
      existing.members.set(lineId, [flowLo, flowHi, naturalSide, cornerInfo, naturalLean, offsetRel, chainK, grounded]);
      const boundsChanged = this._recomputeTrunkBounds(existing);
      return isNewMember || boundsChanged;
    }

    // Creating NEW rows is what trunk_bundling_enabled actually toggles —
    // matching into existing rows (above) must keep working regardless,
    // since config channels' lane assignment depends on membership.
    if (!this._trunkBundlingEnabled) return false;

    const half = this._trunkLineSpacing / 2;
    // crossCenter records the creator's own path coordinate as a stable
    // fact of the row — the centerline every lane offset is measured from
    // (_trunkLaneAssignment) and the anchor the cross-axis band grows
    // symmetrically around as joiners arrive (_recomputeTrunkBounds).
    // Deriving it from the bounds midpoint instead would let band updates
    // feed back into the centerline itself.
    const trunk = {
      id: `trunk:${lineId}:${runIndex}`,
      x1: horizontal ? flowLo : crossCoord - half,
      y1: horizontal ? crossCoord - half : flowLo,
      x2: horizontal ? flowHi : crossCoord + half,
      y2: horizontal ? crossCoord + half : flowHi,
      crossCenter: crossCoord,
      direction: horizontal ? 'horizontal' : 'vertical',
      weight: this._trunkBundleWeight,
      mode: 'prefer',
      line_spacing: this._trunkLineSpacing,
      origin: 'discovered',
      sourceLineId: lineId,
      runIndex,
      // The creator's own natural side is unused (see _trunkLaneAssignment
      // — the creator is removed from the joiner set entirely, it always
      // holds the centerline), stored anyway for shape consistency across
      // every members entry.
      members: new Map([[lineId, [flowLo, flowHi, naturalSide, cornerInfo, naturalLean, offsetRel, chainK, grounded]]])
    };
    this._trunks.push(trunk);
    touchedTrunks?.add(trunk);
    return true;
  }

  /**
   * Finds trunks (config-seeded channels and/or previously-discovered runs
   * from other lines) worth trying to join for this request — two
   * independently-tunable thresholds, not a vague "check if it's close":
   * flow-axis overlap between the line's own span and the trunk's span
   * must be >= trunk_min_overlap (joining is only worth it for a real
   * shared stretch, not a coincidental few-pixel graze), and the
   * perpendicular distance from the line's approximate path to the
   * trunk's lane center must be <= trunk_proximity.
   *
   * Runs on the line's TRUE raw anchor/attach points (`a`/`b` — req.a/b,
   * pre-stub), not the stub-shifted `stubReq.a`/`stubReq.b` this used to
   * take directly. Confirmed as a real, non-cosmetic bug: the mandatory
   * cardinal stub (_applyCardinalStubs) exists purely to guarantee
   * departure/arrival direction and, since the grid-resolution-aware floor
   * (see cardinalStubLengthFor), to escape the same-grid-cell short-
   * circuit — neither purpose has anything to do with "is my overall
   * journey near this trunk." But because discovery used to read the
   * stub-shifted position, stub length was silently doing double duty:
   * whenever a stub's own direction ran along a trunk's CROSS axis (e.g. a
   * horizontal stub approaching a vertical trunk), lengthening the stub
   * for the same-cell fix also dragged the discovery reference point
   * sideways — directly changing the cross-axis proximity verdict.
   * Verified by a direct A/B test (same line, only the resolved
   * grid_resolution changed): a longer stub caused a line to discover and
   * bundle into a trunk a shorter stub did not, producing a completely
   * different route topology, not just a different-looking corner. Using
   * the true anchor makes "is this line's journey near that trunk" a
   * function of the line's own real geometry again, independent of an
   * unrelated implementation detail.
   *
   * Still no extra pathfinding pass paid for a line with no nearby trunk —
   * `a`/`b` are the request's already-known endpoints, no route is
   * computed to evaluate this.
   * @param {string} lineId
   * @param {number[]} a - the line's true raw anchor point (req.a, NOT stubReq.a)
   * @param {number[]} b - the line's true raw attach point (req.b, NOT stubReq.b)
   * @param {Set<string>} excludeIds - ids already present as explicit corridors in the chain
   * @param {Array<object>} [explicitCorridors] - the chain's own corridor objects, for geometric-redundancy filtering
   * @returns {Array<object>} candidate trunks (each tagged with `overlap`), sorted by overlap desc, capped at trunk_max_join_candidates
   * @private
   */
  _discoverTrunkCandidates(lineId, a, b, excludeIds, explicitCorridors = []) {
    if (!this._trunkBundlingEnabled || !this._trunks.length) return [];
    // A candidate that's geometrically redundant with a corridor already in
    // the chain (same direction, centerline inside that corridor's own
    // cross band ± proximity, overlapping flow span) can only ever add a
    // zigzag — the line already travels that region via the explicit
    // corridor, and chaining through both forces an entry/exit pair into
    // each. Typical source: another channel user's own approach/through
    // runs registering as discovered trunks right on top of the channel.
    const redundantWithChain = (t, horizontal, tCrossCenter, tFlowLo, tFlowHi) =>
      explicitCorridors.some(c => {
        if ((c.direction === 'horizontal') !== horizontal) return false;
        const cCrossLo = horizontal ? c.y1 : c.x1;
        const cCrossHi = horizontal ? c.y2 : c.x2;
        if (tCrossCenter < cCrossLo - this._trunkProximity || tCrossCenter > cCrossHi + this._trunkProximity) return false;
        const cFlowLo = horizontal ? c.x1 : c.y1;
        const cFlowHi = horizontal ? c.x2 : c.y2;
        return Math.min(tFlowHi, cFlowHi) - Math.max(tFlowLo, cFlowLo) > 0;
      });
    const candidates = [];
    for (const t of this._trunks) {
      // Exclusions: explicitly-referenced corridors (already in the chain),
      // and trunks this line itself CREATED — a creator joining its own
      // trunk would be pure self-reference. Mere MEMBERSHIP is deliberately
      // NOT an exclusion (it used to be): a joiner becomes a member the
      // moment its bundled route registers, and excluding members meant a
      // joined line's very next recompute couldn't see its own trunk
      // anymore and silently reverted to an independent route, permanently
      // ("join ratchet" — the bundle only survived as long as the route
      // cache did, confirmed by the fixed-point regression test). A member
      // re-discovering its trunk just re-evaluates the same join
      // cost-comparison and re-lands on the same lane — that's what makes
      // "joined" a genuine fixed point.
      if (excludeIds.has(t.id) || t.sourceLineId === lineId) continue;
      // A channel authored with `discoverable: false` is scoped to only the
      // lines that explicitly reference it — those are already excluded
      // above via `excludeIds` (a line's own route_channels-matched force/
      // prefer channels always land in explicitCorridors, and therefore in
      // excludeIds, before discovery ever runs). So anything that reaches
      // this point is by definition NOT one of this line's own declared
      // channels — a non-discoverable channel must never be offered here,
      // full stop. `t.discoverable` is only ever set (by _normalizeChannels)
      // on channel-origin rows, so this is a no-op for discovered trunks.
      if (t.discoverable === false) continue;
      // A ghost shell — a discovered row whose every member (creator
      // included) has moved away — keeps its row for cheap reactivation
      // (see _purgeTrunksForLine) but shouldn't attract NEW joiners to a
      // centerline nobody occupies anymore.
      if (t.origin === 'discovered' && t.members?.size === 0) continue;
      const horizontal = t.direction === 'horizontal';
      const flow = horizontal ? 0 : 1;
      const cross = horizontal ? 1 : 0;
      const lineFlowLo = Math.min(a[flow], b[flow]);
      const lineFlowHi = Math.max(a[flow], b[flow]);
      const tFlowLo = horizontal ? t.x1 : t.y1;
      const tFlowHi = horizontal ? t.x2 : t.y2;
      const overlap = Math.min(lineFlowHi, tFlowHi) - Math.max(lineFlowLo, tFlowLo);
      if (overlap < this._trunkMinOverlap) continue;
      const tCrossCenter = t.crossCenter ?? (horizontal ? (t.y1 + t.y2) / 2 : (t.x1 + t.x2) / 2);
      // Mirrors _channelCrossingPoints' own throughCoord averaging — a
      // rough approximation of where this line's path would sit on the
      // cross axis, good enough for a "is this worth trying" gate (the
      // actual join geometry is computed precisely later, only if this
      // candidate is used). Bypassed when this line is ALREADY a
      // registered member of the trunk: membership was earned by an
      // actually-computed segment's own crossCenter proximity
      // (_mergeOrRegisterTrunk's "existing" matcher, which tests the real
      // segment, not a whole-line proxy) — that's strictly more accurate
      // than this average, and can disagree with it for a line whose
      // journey has a short shared approach run near one end but a
      // far/differently-angled destination (confirmed in the field: a
      // line silently became a registered member of another line's trunk
      // via its own independent route, yet this gate rejected offering
      // that same trunk back to it on the next pass, so the membership
      // had zero effect on the rendered path — perfect unbundled overlap
      // instead of lane-separated bundling). Membership itself
      // self-corrects every pass regardless (see _registerLineSegments'
      // post-scan diff), so this can't pin a line to a trunk its geometry
      // has actually moved away from.
      const isMember = t.members?.has(lineId);
      if (!isMember) {
        // Confirmed as a genuine hard-gate-vs-soft-cost architecture
        // problem this session: a direct sweep (two parallel lines,
        // cross-axis gap 20-50) showed a sharp discontinuity right at this
        // threshold's own default (32) — gap=32 bundles into a cheap,
        // sensible corridor route (cost 337); gap=33, one unit further, is
        // silently never even OFFERED as a candidate, falling back to a
        // plain route that's MORE expensive by every measure (cost 450)
        // purely because this approximate gate missed it by a hair.
        //
        // Widening this gate (e.g. to 2x, letting the real downstream
        // cost comparison decide instead of this crude proxy) fixes that
        // synthetic case cleanly — but was tried and REVERTED: it
        // regressed the ACTUAL live-reported Kelvin config, reintroducing
        // a dogleg in line_3's route that an earlier fix this same session
        // had already eliminated (chainChannels stayed the SAME single
        // trunk in both cases — the regression comes from a ripple effect
        // on lane assignment / candidate ordering elsewhere in the
        // bundling pipeline, not yet isolated). Confirmed causal via
        // direct revert-and-rerun. This is the SECOND time tonight a
        // "widen trunk discovery" fix has had an unexpected, hard-to-
        // predict cost on already-working scenarios (see the overlap fix's
        // own reverted-then-narrowed first attempt) — a real pattern, not
        // a coincidence, suggesting trunk-discovery/lane-assignment
        // interactions in this router are more tightly coupled than they
        // look. Left as the ORIGINAL strict gate rather than ship an
        // unverified fix with a demonstrated regression; a real fix needs
        // the same kind of careful A/B isolation that found the overlap
        // fix's own safe, narrow scope — not attempted further this
        // session given the time already spent finding this out.
        const lineCrossApprox = (a[cross] + b[cross]) / 2;
        if (Math.abs(lineCrossApprox - tCrossCenter) > this._trunkProximity) continue;
      }
      if (redundantWithChain(t, horizontal, tCrossCenter, tFlowLo, tFlowHi)) continue;
      const cand = { ...t, overlap, _isMember: isMember };
      // Prospective band: size this candidate's cross-axis bounds as if the
      // asking line had already joined (see _trunkBandHalfWidth's comment
      // for the deadlock this prevents). Only the request-local copy is
      // widened — the registry row itself grows via _recomputeTrunkBounds
      // when the join actually registers.
      if (t.origin === 'discovered' && Number.isFinite(t.crossCenter)) {
        const half = this._trunkBandHalfWidth(t, lineId);
        if (horizontal) { cand.y1 = t.crossCenter - half; cand.y2 = t.crossCenter + half; }
        else { cand.x1 = t.crossCenter - half; cand.x2 = t.crossCenter + half; }
      }
      candidates.push(cand);
    }
    candidates.sort((p, q) => q.overlap - p.overlap);
    if (candidates.length <= this._trunkMaxJoinCandidates) return candidates;
    // trunk_max_join_candidates caps how many NEW trunks a line will start
    // trying, not how many it's allowed to keep once already a genuine
    // member of each — an already-established multi-trunk membership chain
    // (e.g. a 3-leg horizontal/vertical/horizontal journey, each leg its
    // own trunk) must not have one of its legs arbitrarily dropped just
    // because a fourth, unrelated candidate happens to have more raw
    // flow-axis overlap. Confirmed as a real failure mode: capping by
    // overlap alone kept two same-direction (horizontal) trunks over the
    // vertical one connecting them, producing a genuine zigzag (the line
    // had to independently bridge the gap the dropped trunk would have
    // covered, registering a brand-new uncoordinated trunk of its own in
    // the process instead of reusing the existing one it was already
    // riding). Existing members always survive; the cap only limits how
    // many additional, not-yet-joined candidates get added on top.
    const members = candidates.filter(c => c._isMember);
    const fresh = candidates.filter(c => !c._isMember);
    const freshSlots = Math.max(0, this._trunkMaxJoinCandidates - members.length);
    return [...members, ...fresh.slice(0, freshSlots)];
  }

  /**
   * Entry/exit boundary points for one force-channel crossing, generalizing
   * _computeWaypoint's enter/exit clamp math to an arbitrary position in a
   * chain of channels. approachPoint/departPoint are reference points on
   * either side (the previous cursor and the next channel's center, or the
   * true endpoint for the last channel in the chain) used only to pick which
   * edge is the "near" one and to center the bundled crossing lane — not
   * themselves part of the returned path.
   * @param {object} chan - normalized channel {x1,y1,x2,y2,direction,weight,line_spacing,id}
   * @param {number[]} approachPoint
   * @param {number[]} departPoint
   * @param {string} lineId - req.id, for bundling offset lookup
   * @param {number} [taperBaseline] - minimum flow-axis room to reserve for
   *   a cross-axis-only correction instead of leaving it a zero-length
   *   kink (see the entryFlow/exitFlow grace-zone comment below); 0
   *   preserves the old always-minimal-distance behavior
   * @param {boolean|null} [approachAxisHorizontal] - whether the PREVIOUS
   *   channel in this same chain (the one `approachPoint` was just handed
   *   off from) flows horizontally, or `null` when unknown/not applicable
   *   (the true first channel in a chain, arriving from the raw anchor
   *   stub instead of another channel) — see the taper gate below for why
   *   this narrows when the grace-zone taper actually needs to engage
   * @param {Map<string, {side:number, lean:number, offsetRel:number, k:number, grounded:boolean}>|null} [chainSideHint] -
   *   forwarded verbatim to _trunkLaneAssignment (Chain-Aware Corridor
   *   Lane Consistency, Phase 1) — see that method's own docblock
   * @returns {{ entry: number[], exit: number[], horizontal: boolean, entryAlreadyInside: boolean, exitAlreadyInside: boolean, laneOffset: number, laneIndex: number, laneCount: number, lineSpacing: number }}
   * @private
   */
  _channelCrossingPoints(chan, approachPoint, departPoint, lineId, taperBaseline = 0, approachAxisHorizontal = null, chainSideHint = null) {
    const horizontal = chan.direction === 'horizontal';
    const flow = horizontal ? 0 : 1;   // axis index the line travels along through the channel
    const cross = horizontal ? 1 : 0;  // axis index perpendicular to flow (bundling axis)
    const lo = horizontal ? chan.x1 : chan.y1;
    const hi = horizontal ? chan.x2 : chan.y2;
    const crossLo = horizontal ? chan.y1 : chan.x1;
    const crossHi = horizontal ? chan.y2 : chan.x2;

    const { laneIndex, laneCount, offset } = this._trunkLaneAssignment(chan, lineId, chainSideHint);
    // A discovered trunk's lanes are measured from the creator's own
    // centerline (crossCenter) — not from wherever this line happens to
    // approach — so a joiner always lands a whole lane offset BESIDE the
    // creator's path, never averaged toward it. Config channels have no
    // implicit centerline owner; their reference stays the approach/depart
    // average within the authored band, exactly as before.
    let throughCoord = Number.isFinite(chan.crossCenter)
      ? chan.crossCenter + offset
      : (
          Math.max(crossLo, Math.min(crossHi, approachPoint[cross])) +
          Math.max(crossLo, Math.min(crossHi, departPoint[cross]))
        ) / 2 + offset;
    throughCoord = Math.max(crossLo, Math.min(crossHi, throughCoord));

    const approachFlow = approachPoint[flow];
    const departFlow = departPoint[flow];

    // Clamping each reference point independently to the channel's
    // flow-axis span unifies every case that used to need separate
    // branches: outside on either side snaps to the near edge; already
    // inside is a no-op (keeps its own coordinate); both on the same side
    // both snap to that same near edge (a short graze, not a full
    // traversal-and-back). Critically, this also fixes a real overshoot
    // bug the branch-based version had: when the DEPART reference sits
    // BETWEEN lo and hi (e.g. the true final endpoint's flow coordinate
    // happens to fall within the channel's span, even though it's actually
    // far away on the cross axis), the old logic still forced the exit all
    // the way to the far edge — then had to reverse back toward the depart
    // point's real (shorter) coordinate to continue. Confirmed in the
    // field: a real line whose destination's x fell inside a horizontal
    // channel's x-range produced exactly this there-and-back reversal.
    // Clamping the depart point directly gives the true minimal exit
    // coordinate in every case.
    let entryFlow = Math.max(lo, Math.min(hi, approachFlow));
    let exitFlow = Math.max(lo, Math.min(hi, departFlow));

    // Grace zone: when the approach point already sits inside the channel's
    // flow-axis span AND a real cross-axis lane correction is still
    // required, reserve a small amount of flow-axis room instead of
    // leaving the boundary at EXACTLY the approach point's own coordinate —
    // otherwise the cross-axis correction becomes a zero-length kink with
    // no adjacent segment length for corner-rounding to work with.
    // `taperBaseline` (the same stubLengthFor(stubReq) baseline
    // _pushBundledApproachLegs already uses for its own nudge) is reserved
    // toward wherever the line actually continues, capped at HALF the
    // total flow-axis room available. `laneCount > 1` mirrors
    // _pushBundledApproachLegs's own gate.
    //
    // ENTRY side only, deliberately — an equivalent exit-side taper was
    // tried and reverted: `departPoint` here is `_corridorRefPoint`'s own
    // look-ahead reference for the NEXT channel in a chain (see
    // _computeCorridorRouted's own comment on `nextRef`), not always the
    // line's true final destination — tapering the exit away from that
    // reference re-introduces a small mismatch with the next channel's own
    // entry computation right at the chain boundary, producing a tiny
    // (sub-pixel-scale) residual reversal there. The true final tail leg
    // (last channel in the chain, departPoint genuinely is stubReq.b) has
    // no such conflict, but isn't distinguished from an interior chain
    // boundary at this call site, so exit tapering is skipped uniformly
    // rather than risk it. The entry side has no equivalent look-ahead
    // dependency, so it stays safe.
    //
    // An earlier version of this exact fix was reverted after it broke
    // trunk-lanes.test.js (a trunk's own creator stopped holding its
    // centerline, and a 2-line scenario stopped converging) — root-caused
    // to a SEPARATE, pre-existing latent bug in _registerLineSegments (now
    // fixed there: trunk-matching now prefers the LONGEST run, not
    // positional order, so an artificially-lengthened nudge leg can no
    // longer steal an existing trunk's match from the real, much longer
    // trunk-riding run behind it). That fix is a prerequisite for this one
    // to be safe — reintroducing this taper without it reproduces the
    // exact same regression.
    // Captured BEFORE the taper below can move entryFlow away from
    // approachFlow — see this variable's OWN use just past the taper block
    // for why: the taper's whole purpose is to reserve room by shifting the
    // boundary away from the approach point's own flow coordinate, which is
    // exactly the condition "entryAlreadyInside" tests for. Re-deriving
    // "already inside" from the POST-taper entryFlow (the previous version
    // of this code) made the taper self-defeating: succeeding at its own
    // job (moving entryFlow) flips entryAlreadyInside to false, which
    // escalates this leg's own arrival hint from a soft "don't reverse"
    // guarantee to a HARD channel_axis axis-lock demanding the leg's last
    // move be on the flow axis — geometrically impossible for a leg whose
    // start and end still share the SAME cross-axis-only-correction shape
    // the taper never changed, forcing exactly the kind of artificial
    // there-and-back detour this variable's own comment below already
    // warns about. Confirmed as a real, live bug: a second line joining a
    // shared force channel (laneCount 1->2, taper engages) produced a long,
    // pointless zigzag instead of the clean route each line took alone.
    const entryWasAlreadyInside = entryFlow === approachFlow;
    // The taper's whole premise is "the incoming leg gives zero natural
    // room for this channel's own cross-axis correction" — true when the
    // PREVIOUS channel in the chain flows along the SAME axis as this one
    // (arriving via a leg that only ever moved along the flow axis, so the
    // cross-axis coordinate never had anywhere to come from). But when the
    // previous channel's flow axis is PERPENDICULAR to this one's, the leg
    // connecting them was already travelling along exactly the axis this
    // correction needs — real, natural room already exists, and tapering
    // anyway only relocates a single clean corner into an unnecessary
    // extra dogleg. Confirmed as a real, reported bug: a line chained
    // horizontal-channel -> vertical-channel, joining the vertical
    // channel's shared lane (laneCount > 1), got its entry point shifted
    // 68 units off its own natural position — turning what should have
    // been one clean elbow (matching every other line entering the same
    // channel directly) into a 3-corner jog. `approachAxisHorizontal` is
    // `null` for the true first channel in a chain (arriving from the raw
    // anchor stub, a case this taper was originally built and verified
    // against — left untouched) and otherwise reflects the actual previous
    // channel's own flow axis, straight from the k-loop's own
    // `prevChannelHorizontal` tracking (no new state, reusing what
    // _computeCorridorRoutedAttempt already computes for its continuation
    // hints).
    const noNaturalRoomFromApproach = approachAxisHorizontal === null || approachAxisHorizontal === horizontal;
    if (taperBaseline > 0 && laneCount > 1 && entryWasAlreadyInside && throughCoord !== approachPoint[cross] && noNaturalRoomFromApproach) {
      const halfSpan = Math.abs(departFlow - approachFlow) / 2;
      const dir = Math.sign(departFlow - approachFlow);
      if (dir !== 0) {
        const candidate = Math.max(lo, Math.min(hi, approachFlow + dir * Math.min(taperBaseline, halfSpan)));
        // Grid-quantization alias guard. Whenever this taper's gate fires,
        // _pushBundledApproachLegs' corridorOffset always fully saturates to
        // this exact displacement (rawOffset there is always >= taperBaseline,
        // which IS this displacement's own cap), so the leg this taper
        // actually produces is always the nudge->mid leg, fixed on the flow
        // axis at exactly `candidate`, running the CROSS axis — direction
        // always the OPPOSITE of this channel's own `horizontal` flag.
        // Confirmed as a real, live bug: two different lines' own approach
        // rows, genuinely several real units apart, landed in the SAME grid
        // cell under a coarse grid_resolution — segment registration
        // (_buildCrossingCostGrid) floors a coordinate to its cell,
        // _computeGrid's own w2c/h2c rounds one, and those two quantizations
        // can disagree right at a cell boundary. _buildCrossingCostGrid's
        // real, ~300/cell "parallel-overlap" anti-stacking penalty then fired
        // against another line's ordinary, correctly-un-exempt segment
        // (genuinely outside this channel's own bounds — broadening
        // _buildCrossingCostGrid's own exemption to a mate's WHOLE route was
        // already tried and reverted for a different real bug, and this
        // guard doesn't touch that exemption at all), forcing a large,
        // pointless detour to avoid a "crossing" that was never real at full
        // precision. NOT scoped to bundle-mates (see the guard's own
        // docblock — first shipped mate-scoped, confirmed too narrow by a
        // live follow-up report against a totally unrelated line). This
        // taper is purely cosmetic (see this block's own comment above) —
        // skip it entirely on a detected alias rather than search for an
        // alias-free offset, mirroring this file's own "accept a tighter
        // shape over a detour" pattern used elsewhere for this same taper.
        entryFlow = this._taperAliasesRegisteredSegment(horizontal, candidate, lineId, approachPoint[cross], crossLo, crossHi)
          ? approachFlow
          : candidate;
      }
    }

    // True when the boundary is fundamentally a cross-axis-only move (only
    // throughCoord differs from the approach point) — whether because
    // clamping never moved it at all, or the grace-zone taper above shifted
    // it while preserving that same shape (see entryWasAlreadyInside just
    // above: intentionally NOT re-derived from the post-taper entryFlow).
    // Hard-constraining such a leg's direction to the channel's flow axis
    // anyway is geometrically incompatible with "start and end share this
    // flow coordinate" and forces an artificial there-and-back detour just
    // to satisfy it (confirmed empirically on both boundaries). The caller
    // should relax that leg's hint to a plain geometry fallback instead of
    // a hard 'channel_axis' block when true.
    const entryAlreadyInside = entryWasAlreadyInside;
    const exitAlreadyInside = exitFlow === departFlow;

    const entry = horizontal ? [entryFlow, throughCoord] : [throughCoord, entryFlow];
    const exit  = horizontal ? [exitFlow, throughCoord]  : [throughCoord, exitFlow];
    // laneIndex (raw 0,1,2,...) is exposed alongside the signed laneOffset
    // for the approach/depart legs' own shared corridor (see
    // _pushBundledApproachLegs) — a signed offset can point backward
    // relative to a line's established travel direction, and two lines'
    // offsets can share a magnitude (e.g. -8/+8), so the corridor uses the
    // raw index in a single safe direction instead.
    //
    // laneCount is how many distinct lines currently occupy this corridor
    // (including the asker; for a discovered trunk, including its creator)
    // — see _pushBundledApproachLegs for why this, not laneIndex, is the
    // right gate for whether a nudge/split is actually needed. All three
    // derive from live trunk membership (_trunkLaneAssignment), never from
    // stored assignment state.
    return {
      entry, exit, horizontal, entryAlreadyInside, exitAlreadyInside,
      laneOffset: offset,
      laneIndex,
      laneCount,
      lineSpacing: chan.line_spacing
    };
  }

  /**
   * Build a synthetic single-leg request reusing a base request's routing
   * config (clearance, proximity, cornerRadius, channels, etc.) with new
   * endpoints and per-leg direction hints. firstHint/lastHint are one of:
   * `{ source: 'anchor_side'|'attach_side'|<other>, mode, anchorSide/attachSide }`
   * for the true start/end of the whole line, `{ source: 'channel_axis',
   * horizontal }` for a force-channel leg boundary, or `{ source: 'geometry' }`
   * for a boundary that isn't a real edge-crossing (see _channelCrossingPoints'
   * entryAlreadyInside) and should just fall back to the same dx/dy-based
   * axis preference buildRouteRequest uses for a line with no explicit hint
   * — hard-constraining such a boundary to the channel's flow axis would be
   * geometrically incompatible with it (start and end already share that
   * axis's coordinate) and forces an artificial detour.
   *
   * modeHint/modeHintLast strings are set in addition to the boolean
   * _channelAxisHorizontal* fields because other code (the post-A* grid-snap
   * relaxation and the diagonal-elbow fallback) branches on those strings
   * directly and isn't aware of 'channel_axis'. NOTE the two hint strings use
   * opposite conventions for "horizontal": modeHint:'xy' means horizontal
   * *first*, but modeHintLast:'xy' means vertical *last* ('yx' is horizontal
   * last) — see the A* loop's wantsHorizontalFirst/wantsHorizontalLast checks.
   * @param {object} base
   * @param {number[]} a
   * @param {number[]} b
   * @param {object} firstHint
   * @param {object} lastHint
   * @returns {object}
   * @private
   */
  _buildLegRequest(base, a, b, firstHint, lastHint) {
    const geomAxis = () => {
      const dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]);
      return dx >= dy ? 'xy' : 'yx';
    };
    const modeHint = firstHint.source === 'geometry'
      ? geomAxis()
      : (firstHint.mode ?? (firstHint.horizontal ? 'xy' : 'yx'));
    const modeHintLast = lastHint.source === 'geometry'
      ? geomAxis() // buildRouteRequest mirrors modeHint's own value when neither is explicit — same convention here
      : (lastHint.mode ?? (lastHint.horizontal ? 'yx' : 'xy'));
    return {
      ...base,
      a, b,
      modeHint,
      modeHintLast,
      _hintSourceFirst: firstHint.source,
      _hintSourceLast: lastHint.source,
      anchorSide: firstHint.anchorSide ?? base.anchorSide,
      attachSide: lastHint.attachSide ?? base.attachSide,
      _channelAxisHorizontalFirst: firstHint.source === 'channel_axis' ? firstHint.horizontal : undefined,
      _channelAxisHorizontalLast: lastHint.source === 'channel_axis' ? lastHint.horizontal : undefined,
      // Carried whenever present, regardless of the hint's own primary
      // source — see _computeCorridorRouted's entryHint/departHint
      // comments: a 'channel_axis' hint can ALSO carry a continuationDir
      // as a fallback for when its own axis-lock relieves itself
      // (degenerate axis), not just a bare 'continuation' source. Both
      // sides are load-bearing: a first-side ('departure') version was
      // tried, found to make no observable difference, and reverted
      // earlier this session — then re-confirmed as genuinely necessary
      // once a later, unrelated crossing-cost fix stopped an accidental
      // side effect that had been masking the exact reversal this exists
      // to prevent (see turnaround-regression.test.js's own docblock).
      _continuationDirFirst: firstHint.continuationDir,
      _continuationDirLast: lastHint.continuationDir,
      _continuationHorizontalFirst: firstHint.continuationDir !== undefined ? firstHint.horizontal : undefined,
      _continuationHorizontalLast: lastHint.continuationDir !== undefined ? lastHint.horizontal : undefined
    };
  }

  /**
   * Pushes the "between crossings" leg (departure from an anchor/previous
   * exit toward the next channel entry, or toward the true final endpoint).
   * A single unsplit leg lets the pathfinder pick its own bend order, which
   * typically minimizes bends by traveling the long (flow) direction first
   * and correcting the short (cross) distance only right at the end —
   * meaning two lines that share a similar departure point (e.g. the same
   * stub x-coordinate from vertically-stacked same-anchor_side controls)
   * run visually coincident for nearly their whole length, diverging only
   * in the final few pixels before each one's own bundled lane. Confirmed
   * as a real, reported issue: "two of the lines touch each other before
   * coming into the channel."
   *
   * When `lineSpacing` is set and MORE THAN ONE line has registered at this
   * channel/trunk so far (`laneCount > 1` — see `_channelCrossingPoints`'s
   * `laneCount`, NOT this line's own `laneIndex`), splits into three legs
   * that nudge onto this line's own corridor immediately, travel the whole
   * shared stretch already separated, then correct back to the true
   * boundary coordinate at the very end. The nudge uses the RAW per-line
   * lane index (0,1,2,...), not the crossing's own centered ±offset: a
   * centered value can point backward relative to the leg's established
   * travel direction (confirmed: produced a real reversal right after the
   * anchor's own stub), and two different lines' centered offsets can
   * share a magnitude (e.g. -8/+8), which would collide once reduced to a
   * single safe direction. The raw index, always applied in this leg's own
   * net flow direction (`Math.sign(to[flow]-from[flow])`), is always
   * non-negative and always distinct per line, so it can never reverse and
   * never collide.
   *
   * Gating on `laneCount > 1` rather than `laneIndex > 0` is deliberate and
   * fixes a real, confirmed bug: whichever single line happens to register
   * FIRST at a corridor always has `laneIndex === 0`, and gating on that
   * index alone meant lane 0 NEVER got this nudge treatment, regardless of
   * how many siblings later joined — so lane 0 kept taking the single,
   * unconstrained fallback below and could ride visually coincident with a
   * sibling for nearly its whole length, the EXACT symptom this whole
   * mechanism exists to prevent, just relocated onto lane 0 specifically.
   * `laneCount` (how many DISTINCT lines have registered here, regardless
   * of which index THIS line holds) is the correct gate: "is there really
   * something to separate from," not "am I the second-or-later line."
   * Because the discovery loop (`AdvancedRenderer._discoverLineRoutes`)
   * re-evaluates every line multiple times as the registry fills in, lane
   * 0's own later passes correctly see `laneCount` grow past 1 the moment
   * a sibling joins, and self-correct into the split — something a single
   * declaration-order pass could never guarantee for whichever line
   * happened to arrive first.
   *
   * Without meaningful spacing (`lineSpacing` falsy) or with no real
   * sibling (`laneCount <= 1`, this line is genuinely alone here), the
   * plain unsplit fallback below is used — there's nothing to separate
   * from, and forcing a specific correction order unconditionally can
   * directly conflict with the true boundary hint's own hard-blocked
   * direction (see the fallback's own comment).
   *
   * The interior boundaries (the nudge and the cross-axis correction) are
   * intentionally left unconstrained ('geometry') rather than hard-blocked
   * to the channel's flow axis: they're small, interior adjustments, not
   * real edge-crossings — the actual directional guarantee only needs to
   * hold at the TRUE boundaries, which are the fixed stub segment already
   * spliced on before `from`, and `to` itself (the real channel entry/exit
   * or endpoint).
   * @param {object[]} legs - leg array to push onto
   * @param {object} stubReq - base request (for _buildLegRequest)
   * @param {number[]} from
   * @param {number[]} to
   * @param {boolean} horizontal - the RELEVANT channel's own flow axis (the
   *   one being approached, or — for the trailing leg — the one just
   *   departed), not necessarily related to `from`/`to`'s own geometry
   * @param {number} laneIndex - this line's raw 0,1,2,... lane index at
   *   that channel (see _trunkLaneAssignment)
   * @param {number} laneCount - how many distinct lines have registered at
   *   that channel/trunk so far (see _channelCrossingPoints)
   * @param {number} lineSpacing - that channel's line_spacing
   * @param {object} firstHint - the true hint governing departure from `from`
   * @param {object} lastHint - the true hint governing arrival at `to`
   * @param {object} chan - the corridor being entered
   * @param {object[]|null} [bundleEntryHints] - collects reverse-curve hints for the bundle entry
   * @private
   */
  _pushBundledApproachLegs(legs, stubReq, from, to, horizontal, laneIndex, laneCount, lineSpacing, firstHint, lastHint, chan, bundleEntryHints = null) {
    const flow = horizontal ? 0 : 1;
    const cross = horizontal ? 1 : 0;
    // Baseline uses the SAME threshold as the cardinal-side lead-out/lead-in
    // stubs (2x corner radius, floored at MIN_STUB_LENGTH) — a nudge whose
    // length is just the raw per-line spacing (e.g. 8px) caps the corner-
    // rounding formula's own lenIn/2 clamp at 4px regardless of the
    // configured radius, and a consecutive-corner adjustment (in
    // _applyCornerRounding, meant to prevent two REAL adjacent corners'
    // trims from overlapping) then shrinks it further because it doesn't
    // know a degenerate 180° pass-through point (the collinear stub-to-
    // nudge boundary) isn't a real competing corner. Confirmed as a real
    // regression: rendered as a near-sharp corner instead of the
    // configured radius. Each line still gets a distinct, non-overlapping
    // lane (the baseline is shared by every offset line; only the
    // `laneIndex * lineSpacing` term needs to differ between them), just
    // comfortably long enough to round properly too.
    // Clamped to the actual distance available to `to` — unreachable/inert
    // for today's config-channel callers (a real channel entry is
    // typically far enough from the anchor that this never binds), but
    // load-bearing once a discovered trunk's entry point can legitimately
    // sit close to a line's own anchor (the exact scenario this whole
    // feature targets: near-adjacent departures). Without the clamp, the
    // nudge can overshoot past `to` and produce a reversal — the same
    // class of bug _noOvershootStub was built to prevent for cardinal
    // stubs, applied here to the corridor nudge instead.
    //
    // stubLengthFor's own corner_radius is capped here, not used bare — the
    // two corners this nudge actually creates (the flow-to-cross turn at
    // `nudge`, and the cross-to-flow turn at `mid`) sit on a SHARED
    // cross-axis segment whose own length is this crossing's lane-offset
    // distance (line_spacing-driven), not corner_radius. _estimateCornerRadii's
    // own clamp (min(radiusGlobal, legLength/2)) plus its consecutive-corner
    // fill-fraction (segmentLength*0.65, split evenly — see that function's
    // own comment) means these two corners can never actually render past
    // roughly `crossDist*0.325` regardless of how large corner_radius is —
    // reserving `2*corner_radius` of FLOW-axis room for a corner the
    // CROSS-axis geometry alone already caps far lower is real, measured
    // waste (confirmed live: a bundled corridor's lead-in ran a full
    // 2*34=68 units before its first turn when the achieved corner radius
    // there was only ever ~8-15px, entirely set by an 8-12px line_spacing).
    // Capped, not replaced: Math.min keeps corner_radius as the reservation
    // whenever the cross-axis distance is generous enough to actually need
    // it (crossDist*0.325 >= corner_radius), so nothing changes for a
    // config where this estimate isn't the tighter bound — only ever
    // shrinks the reservation, never grows it past what stubLengthFor(
    // stubReq) already produced.
    const available = Math.abs(to[flow] - from[flow]);
    // Bundle-ENTRY legs only (bundleEntryHints truthy — see this
    // function's own doc comment above and _buildBundleEntryReverseCurves):
    // drop the unconditional per-lane stagger. It exists to keep sibling
    // lines' lane-separation jogs from rendering visually coincident (see
    // the docblock above this function), but the conflict-extension
    // search just below (`_pureCrossAxisLegTooCloseToOtherLine`) already
    // re-derives exactly that staggering, on demand, whenever a real
    // conflict is actually detected against currently-registered sibling
    // geometry — an UNCONDITIONAL stagger here pushes every bundle
    // member's entry bend apart even when nothing requires it, which is
    // what made a whole bundle's entry render as a staircase instead of a
    // converging "comb" even after the radii themselves were coordinated
    // to match. EXIT legs (bundleEntryHints null — the tail/departure
    // call site) keep the original, unconditional stagger completely
    // unchanged: exit-leg saturation (`midIsTo`, below) has its own
    // documented, previously-regressed sensitivity to this term's
    // magnitude, and this feature was deliberately scoped to never touch
    // that leg (see _buildBundleEntryReverseCurves's own docblock).
    const laneStagger = bundleEntryHints ? 0 : laneIndex * lineSpacing;
    const legacyRawOffset = stubLengthFor(stubReq) + laneStagger;
    // Only apply the cross-axis-based shrink when doing so doesn't change
    // whether this offset SATURATES against `available` — i.e. never turn
    // an already-saturating (legacyRawOffset >= available) case into a
    // non-saturating one. Saturation is what makes `mid` coincide EXACTLY
    // with `to` (see this function's own comment on `midIsTo`, further
    // below): the departure-from-corridor-to-true-destination leg often
    // relies on exactly this to collapse what would otherwise be a genuine
    // 3-leg structure into a single clean elbow. Confirmed as a real
    // regression when this guard was missing: shrinking the offset
    // unconditionally flipped a line's corridor-exit from 1 clean corner
    // (radius-capped by the old, larger, saturating offset) to 2 smaller
    // corners (a real, structurally different S-curve) purely because the
    // new, smaller offset no longer overshot `available` — correct in
    // isolation for the ENTRY case this fix targets, but a genuine
    // regression for an EXIT leg that was depending on saturation, not on
    // the corner_radius reservation itself, for its own clean shape.
    let rawOffset = legacyRawOffset;
    // Bundle-ENTRY legs skip this shrink entirely (see the laneStagger
    // comment above for the identical bundleEntryHints-based scoping):
    // the crossDist*0.325 estimate below assumes a plain 90°-quarter-
    // circle fillet, which really can never render past that regardless
    // of reserved room — but bundle-entry corners now render via
    // _buildBundleEntryReverseCurves' partial-sweep construction instead,
    // which CAN use the full stubLengthFor(stubReq) reservation to reach
    // much closer to the configured corner_radius. Shrinking the
    // reservation here would starve that construction of room it can
    // actually put to good use. EXIT legs are unaffected — they still
    // render as plain quarter-circle fillets, so the original shrink
    // still applies to them unchanged.
    if (legacyRawOffset < available && !bundleEntryHints) {
      const crossDist = Math.abs(to[cross] - from[cross]);
      const crossAxisRadiusEstimate = crossDist * 0.325;
      const effectiveRadius = Math.min(stubReq.cornerRadius || 0, crossAxisRadiusEstimate);
      rawOffset = stubLengthFor({ ...stubReq, cornerRadius: effectiveRadius }) + laneStagger;
    }
    let corridorOffset = lineSpacing && laneCount > 1 && from[flow] !== to[flow]
      ? Math.sign(to[flow] - from[flow]) * Math.min(rawOffset, available)
      : 0;
    // Grid-quantization alias guard — same mechanism, same reasoning as
    // _channelCrossingPoints' own entry-taper guard (see that function's
    // _taperAliasesRegisteredSegment call for the full bug writeup), just
    // reused here because this SAME saturating-offset shape (nudge[flow]
    // landing on to[flow] whenever rawOffset >= available) isn't unique to
    // the taper: it happens unconditionally whenever a real corridor
    // boundary sits close enough to the approach point on the flow axis
    // (e.g. a channel whose own bounds don't reach all the way to a line's
    // anchor row) that `available` alone determines corridorOffset,
    // regardless of whether the taper's own gate ever fires. Confirmed as
    // a real, live bug via a follow-up report: the resulting nudge[flow]
    // (here, not inside the taper) aliased with another line's own
    // registered row the identical way, producing the identical pointless
    // detour — and the earlier fix (downgrading a resulting midIsTo leg's
    // hard channel_axis hint) was necessary but not sufficient on its own,
    // since a soft hint still lets A* CHOOSE the cheap-looking detour when
    // the underlying cost bias is the real cause. If the candidate would
    // alias, treat this leg as having no real bundling room to offer
    // (corridorOffset 0) rather than committing to a coordinate that risks
    // a false-positive "crossing" — this nudge is purely cosmetic (the
    // line still reaches the correct, already lane-separated `to`), never
    // load-bearing for correctness.
    if (corridorOffset && chan) {
      const crossLo = horizontal ? chan.y1 : chan.x1;
      const crossHi = horizontal ? chan.y2 : chan.x2;
      if (this._taperAliasesRegisteredSegment(horizontal, from[flow] + corridorOffset, stubReq.id, from[cross], crossLo, crossHi)) {
        corridorOffset = 0;
      }
    }
    // If the (nudge,mid) leg this offset produces would run unsafely close
    // to another line's already-registered segment (the exact same check
    // `_maybeStraightenPureCrossAxisLeg` uses post-search — see its own
    // docblock — reused here PRE-search instead), extend the offset in
    // lineSpacing-sized steps, up to the same `available` bound already in
    // force, until it clears. Confirmed via the reported live scenario:
    // this specific conflict is real (a small, lane-index-driven nudge
    // landing squarely on another line's own still-active approach row),
    // not a phantom cost-grid artifact — the fix belongs here, at the
    // nudge distance's own source, rather than as a post-hoc straightening
    // of whatever detour the pathfinder finds around it. Purely additive:
    // when the original offset is already safe (the common case), the
    // very first check below finds it so and nothing changes; when no
    // safe extension exists within `available` either, `corridorOffset`
    // is left exactly as computed above, and the pre-existing (possibly
    // inelegant, but safe) detour mechanism downstream is unaffected.
    if (corridorOffset && lineSpacing > 0) {
      const sign = Math.sign(corridorOffset);
      let candidate = corridorOffset;
      let safeCandidate = null;
      for (let iter = 0; iter < 20; iter++) {
        const candNudge = horizontal ? [from[0] + candidate, from[1]] : [from[0], from[1] + candidate];
        const candMid = horizontal ? [candNudge[0], to[1]] : [to[0], candNudge[1]];
        if (!this._pureCrossAxisLegTooCloseToOtherLine(candNudge, candMid, stubReq.id, stubReq.width)) {
          safeCandidate = candidate;
          break;
        }
        const next = candidate + sign * lineSpacing;
        if (Math.abs(next) > available) break;
        candidate = next;
      }
      // No room further on (the corridor starts right there, so every member of a
      // bundle entry bends at the same spot): bend EARLIER instead, in lineSpacing
      // steps back toward `from`. A sibling with a longer climb into the bundle then
      // keeps the shared spot and this one turns inside it, the two corners nested
      // rather than one line's corner sweeping through the other's climb (2026-11-19,
      // the Live Demo routing view: B and C both bent at x 198, B's arc touching C).
      // Checked against UNTRIMMED geometry: an earlier bend that would cross a
      // sibling's straight row is refused even where that row ends in a rounded
      // corner, so only the line whose earlier bend is genuinely clear moves.
      // Only for that comb collision (another line climbing alongside, closer than a
      // lane): any other conflict keeps its old answer, or a line trying a trunk it
      // then leaves could swing between joining and not on every pass (the line
      // overlay docs' two-card example did, with a smaller corner as the trace).
      if (safeCandidate === null && bundleEntryHints) {
        const nudge = horizontal ? [from[0] + corridorOffset, from[1]] : [from[0], from[1] + corridorOffset];
        const mid = horizontal ? [nudge[0], to[1]] : [to[0], nudge[1]];
        // Only for a line already in this corridor (an earlier pass placed it there):
        // offering a clear way in to a line only trying the corridor made the two-card
        // example in the line overlay docs swing between joining and not on every pass.
        const member = !!chan?.members?.has?.(stubReq.id);
        if (member && this._siblingClimbsAlongside(nudge, mid, stubReq.id, lineSpacing)) {
          for (let back = corridorOffset - sign * lineSpacing; sign * back >= lineSpacing; back -= sign * lineSpacing) {
            const candNudge = horizontal ? [from[0] + back, from[1]] : [from[0], from[1] + back];
            const candMid = horizontal ? [candNudge[0], to[1]] : [to[0], candNudge[1]];
            if (!this._pureCrossAxisLegTooCloseToOtherLine(candNudge, candMid, stubReq.id, stubReq.width, true)) {
              safeCandidate = back;
              break;
            }
          }
        }
      }
      if (safeCandidate !== null) corridorOffset = safeCandidate;
    }
    if (!corridorOffset) {
      // NOTE: a cross-axis-only split (from[flow] === to[flow'] but
      // from[cross] !== to[cross]) was tried here — unconditionally
      // downgrading firstHint to 'geometry' whenever laneCount > 1 — and
      // reverted. It regressed a case where the existing hard hint was
      // harmless: a line routing around its own anchor box's obstacle
      // needed a sideways-first move regardless, which the hard
      // "don't reverse the stub's departure" block already produced for
      // free; discarding that hint let the pathfinder wander into a
      // slightly different, wobblier detour instead. The genuinely-needed
      // case (a discovered trunk's real lane-offset entry falls behind the
      // stub, forcing an actual reversal) is handled by
      // _computeManhattan's degenerate-and-soft bailout once _computeGrid
      // legitimately returns null for the (still hard-blocked, via 1a's
      // 'anchor_stub'/'attach_stub' downgrade) unsplit fallback below —
      // no separate softening needed here.
      // No real bundling need — this line is genuinely alone at this
      // channel/trunk (laneCount <= 1) or there's no spacing configured.
      // Fall back to a single, unsplit leg with the TRUE hints, letting
      // the pathfinder pick its own natural, hint-compatible shape exactly
      // as it did before this feature existed. This is not just the
      // simpler option: forcing a specific correction order unconditionally
      // can directly conflict with the true boundary hint's own
      // hard-blocked direction — e.g. anchor_side:'top' hard-blocks
      // straight-down travel, but a blind cross-axis-first order for a
      // horizontal channel with a top/bottom departure side IS
      // straight-down travel. Confirmed as a real regression: produced a
      // genuine reversal for exactly that combination.
      legs.push(this._buildLegRequest(stubReq, from, to, firstHint, lastHint));
      return;
    }
    // A real corridor to separate: nudge onto this line's own lane
    // immediately (a small FLOW-axis move — safe regardless of firstHint,
    // since it's perpendicular to whatever cross-axis direction firstHint
    // might hard-block), travel the shared stretch there, then correct
    // back to the true boundary coordinate. Both interior boundaries are
    // left unconstrained ('geometry') — they're small interior
    // adjustments, not real edge-crossings, so the true directional
    // guarantee only needs to hold at the real boundaries: the fixed stub
    // already spliced on before `from`, and `to` itself.
    const nudge = horizontal ? [from[0] + corridorOffset, from[1]] : [from[0], from[1] + corridorOffset];
    const mid = horizontal ? [nudge[0], to[1]] : [to[0], nudge[1]];
    // `mid` coincides EXACTLY with `to` whenever corridorOffset reached its
    // full `available` clamp (the common case — corridorOffset's own
    // magnitude is capped at `available`, i.e. |to[flow]-from[flow]|, so
    // nudge[flow] lands exactly on to[flow] whenever rawOffset >=
    // available). When that happens, the (nudge,mid) leg IS the true
    // final arrival at `to` — its own hardcoded {geometry} last-hint
    // otherwise leaves that arrival's direction completely unconstrained,
    // with no visibility into whatever comes immediately after `to`
    // (typically the mandatory entry->exit crossing this whole approach
    // exists to reach). Confirmed as a real, reported bug: an unconstrained
    // arrival detoured around an obstacle and came back from the wrong
    // side, producing a same-axis reversal right at `to` — a mandatory
    // point the post-hoc reversal backstop correctly refuses to collapse.
    // The (mid,to) leg below still gets `lastHint` too, for the rarer case
    // where they're NOT the same point (corridorOffset clamped by
    // `rawOffset` instead, leaving genuine residual distance for a real
    // third leg) — passing the real hint to whichever leg turns out to be
    // the actual final arrival, without needing to know in advance which
    // one that'll be.
    const midIsTo = mid[0] === to[0] && mid[1] === to[1];
    // When mid coincides with to, the (nudge,mid) leg's own endpoints
    // ALWAYS share the flow-axis coordinate — mid[flow] === nudge[flow] by
    // construction (see mid's own definition above: it literally copies
    // nudge's flow coordinate), a structural invariant independent of
    // whatever triggered `lastHint`. A hard 'channel_axis' lock demands a
    // genuine flow-axis LAST move, which is geometrically impossible for a
    // leg that never has any flow-axis distance to give — exactly the same
    // "hard block incompatible with same-flow-coordinate endpoints" class
    // entryAlreadyInside exists to prevent, just for the (nudge,mid) leg's
    // OWN geometry rather than the outer cursor/entry relationship
    // entryAlreadyInside is computed from. Confirmed as a real, live bug:
    // once the full flow-axis crossing distance saturates entirely inside
    // the (from,nudge) leg (available < rawOffset — a real corridor
    // boundary sitting close enough to the approach point, e.g. a channel
    // whose own bounds don't reach all the way to the line's anchor row),
    // (nudge,mid) is left with zero remaining flow distance yet still
    // inherited the hard lock meant for the OUTER crossing — forcing a
    // large, pointless detour just to sneak a flow-axis wiggle in at the
    // very end. Downgraded exactly like the entryAlreadyInside-true case
    // already does at the call site: a real continuationDir (still present
    // on a 'channel_axis' hint as supplementary info, regardless of which
    // branch built it) softens to a reversal-only 'continuation' block;
    // otherwise fully unconstrained 'geometry'.
    const midLastHint = midIsTo && lastHint.source === 'channel_axis'
      ? (lastHint.continuationDir ? { source: 'continuation', continuationDir: lastHint.continuationDir, horizontal: lastHint.horizontal } : { source: 'geometry' })
      : (midIsTo ? lastHint : { source: 'geometry' });
    // Mirrors midIsTo's own reasoning on the OTHER boundary: the
    // (from,nudge) leg's own departure IS the true departure from `from`
    // (there's no ambiguity here the way midIsTo resolves which interior
    // leg is the real arrival) — so a real firstHint (e.g. 'continuation',
    // carrying the previous channel's own known flow direction when
    // prevExitAlreadyInside left nothing else to anchor a guarantee to)
    // needs to reach THIS leg, not the hardcoded, fully unconstrained
    // 'geometry' this always got before. Left as-is for
    // 'anchor_side'/'anchor_stub' (the true k===0 first-departure case,
    // proven stable): that hard reversal-only block already targets the
    // RAW anchor's own cardinal direction, a guarantee this nudge move is
    // presumed perpendicular to (see this function's own docblock) —
    // untouched to avoid disturbing that separately-verified path.
    const fromIsAnchorHint = firstHint.source === 'anchor_side' || firstHint.source === 'anchor_stub';
    legs.push(this._buildLegRequest(stubReq, from, nudge, fromIsAnchorHint ? { source: 'geometry' } : firstHint, { source: 'geometry' }));
    legs.push(this._buildLegRequest(stubReq, nudge, mid, { source: 'geometry' }, midLastHint));
    legs.push(this._buildLegRequest(stubReq, mid, to, { source: 'channel_axis', horizontal }, lastHint));
    // Record this line's own lane-separation jog (the nudge/mid corner
    // pair, by coordinate — see _buildBundleEntryReverseCurves) so bundle
    // members entering the SAME channel can later agree on a shared,
    // uniform radius instead of each independently rendering at its own
    // crossDist-derived size. Only ever populated by the caller at the
    // entry-leg call site (never the tail/departure call site), so this
    // never touches the exit leg's own saturation-reliant (midIsTo) shape.
    if (bundleEntryHints && chan?.id) {
      bundleEntryHints.push({ nudge: nudge.slice(), mid: mid.slice(), channelId: chan.id });
    }
  }

  /**
   * Orders the corridors a line will chain through. Explicit route_channels
   * are reordered by _orderCorridorChain (see its own docblock for why
   * trusting the declared array order was wrong). Discovered trunks have no
   * authored order at all, so they're appended after, sorted by ascending
   * flow-distance from the line's own start point — deliberately NOT folded
   * into the same permutation search as the explicit ones: an unbounded,
   * dynamically-changing set of simultaneously discovered trunks with mixed
   * flow axes is a genuinely harder, previously-investigated-and-abandoned
   * problem (doc/architecture/msd/routing.md's Known Limitations), unlike
   * the small, static, known-up-front explicit set. A suboptimal merge
   * order here can only make the resulting chain lose the cost-comparison
   * against the plain route more often — never produce a broken path,
   * since each leg is still independently pathfound and direction-
   * guaranteed.
   * @param {Array<object>} explicitCorridors
   * @param {Array<object>} discoveredTrunks
   * @param {object} stubReq
   * @returns {Array<object>}
   * @private
   */
  _mergeCorridors(explicitCorridors, discoveredTrunks, stubReq) {
    const ordered = this._orderCorridorChain(explicitCorridors, stubReq);
    if (!discoveredTrunks.length) return ordered;
    const distTo = (t) => {
      const horizontal = t.direction === 'horizontal';
      const flow = horizontal ? 0 : 1;
      const lo = horizontal ? t.x1 : t.y1;
      const hi = horizontal ? t.x2 : t.y2;
      return Math.min(Math.abs(stubReq.a[flow] - lo), Math.abs(stubReq.a[flow] - hi));
    };
    // _autoJoined marks every entry THIS line did not itself list in its own
    // route_channels — i.e. everything discoveredTrunks contributed, not
    // just entries whose underlying row happens to be origin:'discovered'.
    // A `discoverable: true` config channel a line never referenced is
    // exactly as automatic a join, from that line's own perspective, as a
    // genuinely-discovered trunk — confirmed as the same discount-farming
    // bug _trunkBundleDiscountCap already guards against (see that
    // constant's own comment), just reachable through a second door:
    // origin:'channel' unconditionally skipped the cap on the theory that
    // a channel's own EXISTENCE is always a deliberate, user-authored
    // choice — true, but not the same claim as "this specific line's use
    // of it was deliberate," which is the thing the cap actually needs to
    // gate on. Spread (never mutate `t` itself) — `t` is still the live,
    // shared row object read directly out of `this._trunks`/`this._channels`
    // elsewhere; tagging it in place would leak this per-request,
    // per-asking-line flag onto every OTHER line's own view of the same row.
    const sorted = discoveredTrunks.slice().sort((p, q) => distTo(p) - distTo(q))
      .map(t => ({ ...t, _autoJoined: true }));
    return [...ordered, ...sorted];
  }

  /**
   * Determines the traversal order for a line's own EXPLICITLY configured
   * route_channels by exact, exhaustive-permutation total-distance
   * minimization over each channel's own centroid — rather than trusting
   * the config array's declared order. Confirmed as a real, reported bug:
   * the Studio UI's own channel picker (a plain checkbox list — see
   * lcards-msd-studio-dialog.js's channel-routing-options section) has no
   * ordering control at all, so "the declared array order expresses the
   * user's intent" cannot actually be true in practice — whatever order
   * channels happen to serialize in is arbitrary from the user's own
   * point of view. A chain whose declared order didn't match the physical
   * anchor->destination path produced a route that entered a later
   * channel's own territory, backed out into an earlier one, then
   * re-entered the later one a second time — a visible zigzag with no way
   * for the user to fix it short of hand-editing YAML array order, which
   * the UI never exposes as a concept at all.
   *
   * Deliberately scoped to EXPLICIT corridors only (not discovered trunks
   * — see _mergeCorridors' own distance sort for those): a user-authored
   * chain is, in practice, almost always 2-3 channels, small enough for an
   * exact brute-force permutation search (capped below at 6 channels,
   * 6!=720 permutations, comfortably sub-millisecond) — unlike discovered-
   * trunk ordering, an unbounded, dynamically-changing set across
   * discovery passes that this session's history already investigated and
   * explicitly abandoned as needing "a genuinely different, convergence-
   * verified ordering metric" (see doc/architecture/msd/routing.md's Known
   * Limitations) — that harder problem is NOT what this function attempts.
   * @param {Array<object>} explicitCorridors
   * @param {object} stubReq
   * @returns {Array<object>}
   * @private
   */
  _orderCorridorChain(explicitCorridors, stubReq) {
    if (explicitCorridors.length <= 1) return explicitCorridors;
    if (explicitCorridors.length > 6) return explicitCorridors; // combinatorial safety cap; not a realistic authored shape
    const centroid = (c) => [(c.x1 + c.x2) / 2, (c.y1 + c.y2) / 2];
    const points = explicitCorridors.map(centroid);
    let bestOrder = explicitCorridors.map((_, i) => i);
    let bestCost = Infinity;
    const permute = (arr, k) => {
      if (k === arr.length) {
        let cost = 0;
        let cur = stubReq.a;
        for (const idx of arr) {
          const p = points[idx];
          cost += Math.hypot(p[0] - cur[0], p[1] - cur[1]);
          cur = p;
        }
        cost += Math.hypot(stubReq.b[0] - cur[0], stubReq.b[1] - cur[1]);
        if (cost < bestCost) { bestCost = cost; bestOrder = arr.slice(); }
        return;
      }
      for (let i = k; i < arr.length; i++) {
        [arr[k], arr[i]] = [arr[i], arr[k]];
        permute(arr, k + 1);
        [arr[k], arr[i]] = [arr[i], arr[k]];
      }
    };
    permute(bestOrder.slice(), 0);
    return bestOrder.map(i => explicitCorridors[i]);
  }

  /**
   * Channel-forced routing: composes the force AND prefer channels
   * referenced by stubReq (in their declared route_channels order) into
   * legs — approach, through, approach, through, ..., depart — each
   * computed by the SAME _computeGrid (and, in smart mode, _refineSmart)
   * used everywhere else, so every leg automatically inherits obstacle
   * avoidance and prefer/avoid cost bias. Only the true first leg's start
   * and true last leg's end carry the outer request's real
   * anchor_side/attach_side hints; every channel-boundary crossing gets a
   * 'channel_axis' hard block instead (see the A* loop's
   * _hintSourceFirst/_hintSourceLast === 'channel_axis' branches),
   * guaranteeing the crossing itself follows the channel's configured
   * direction with no U-turn.
   *
   * This candidate is MANDATORY for 'force' channels but OPTIONAL for
   * 'prefer' ones — the caller (computePath) decides whether to actually
   * use it. That split exists because a per-cell A* cost bias
   * (_buildChannelCostGrid) can only ever discount a cell down to
   * MIN_STEP_COST (never negative — A* needs non-negative edges to stay
   * correct), which caps the total achievable reward at roughly
   * `channel_width_in_cells × ~1` — nowhere near enough to outweigh a real
   * detour to a channel that isn't already on the natural path. Building
   * this candidate and comparing its REAL, distance-based cost (via
   * _channelDelta, not grid cells) against the plain route's cost sidesteps
   * that ceiling entirely — confirmed necessary in the field: at
   * grid_resolution 64 a ~190px-wide prefer channel could get at most ~2.7
   * total discount, while even a one-turn detour costs more than that.
   * @param {object} stubReq - already stub-shifted request (see computePath)
   * @param {boolean} smart - whether to run _refineSmart per leg
   * @param {Array<object>} corridors - explicit force/prefer channels AND/OR
   *   discovered trunks to chain through, in the order they should be
   *   visited (see _mergeCorridors — explicit route_channels are reordered
   *   by total-distance minimization, see _orderCorridorChain; discovered
   *   trunks are appended by proximity). A channel and a discovered trunk
   *   are indistinguishable here — both are plain
   *   {id,x1,y1,x2,y2,direction,weight,line_spacing} objects.
   * @returns {object|null} route result, or null if `corridors` is empty
   * @private
   */

  /**
   * A corridor's own reference point on its lane-offset centerline, not its
   * raw geometric midpoint — used as the "next corridor" lookahead when
   * computing the PREVIOUS corridor's exit clamp. See the call site's
   * comment for the overshoot-then-reverse bug this fixes.
   * @param {object} chan
   * @param {string} lineId
   * @param {Map<string, {side:number, lean:number, offsetRel:number, k:number, grounded:boolean}>|null} [chainSideHint] -
   *   forwarded verbatim to _trunkLaneAssignment (Chain-Aware Corridor
   *   Lane Consistency, Phase 1) — MUST be the same hint the caller's own
   *   loop iteration passes to _channelCrossingPoints for this same
   *   corridor, or this look-ahead and the real per-corridor computation
   *   it's looking ahead FROM can disagree — see _computeCorridorRoutedAttempt's
   *   own call site comment for the overshoot-then-reverse bug class this
   *   guards against.
   * @returns {number[]}
   * @private
   */
  _corridorRefPoint(chan, lineId, chainSideHint = null) {
    const horizontal = chan.direction === 'horizontal';
    const flowMid = horizontal ? (chan.x1 + chan.x2) / 2 : (chan.y1 + chan.y2) / 2;
    const offset = Number.isFinite(chan.crossCenter) ? this._trunkLaneAssignment(chan, lineId, chainSideHint).offset : 0;
    const throughCoord = Number.isFinite(chan.crossCenter)
      ? chan.crossCenter + offset
      : (horizontal ? (chan.y1 + chan.y2) / 2 : (chan.x1 + chan.x2) / 2);
    return horizontal ? [flowMid, throughCoord] : [throughCoord, flowMid];
  }

  /**
   * Thin wrapper around _computeCorridorRoutedAttempt: on a RETRY_FORCE_ONLY
   * sentinel (a non-force chain member conflicted with the chain's own
   * mandatory force channel(s) — see the attempt's own comments at its
   * obstacle-landing and self-intersect checks), drop every non-force
   * member and retry once, force-only. Guaranteed non-recursive: both
   * trigger sites require hasForceChannel true AND at least one non-force
   * member, so `forceOnly` is always a proper, non-empty subset of
   * `corridors` — on the retry every remaining channel is force, so
   * neither check's "conflict" branch can ever fire again.
   * _registerLineSegments runs once, at computePath level, strictly after
   * this returns either way, so invoking the attempt twice here has no
   * double-registration risk.
   * @param {object} stubReq
   * @param {boolean} smart
   * @param {object[]} corridors
   * @returns {object|null}
   * @private
   */
  /**
   * True when the straight line from `a` to `b` passes unsafely close to
   * another line's already-registered segment — sampled at a handful of
   * points along the candidate (it's always short: this is only ever
   * called for a structurally pure cross-axis correction leg, see
   * `_maybeStraightenPureCrossAxisLeg`), using the exact same real, un-
   * quantized point-to-segment distance `_distanceToNearestOtherLineSegment`
   * already computes — no grid cells involved.
   *
   * Deliberately checks EVERY nearby segment regardless of orientation, not
   * just parallel ones. A parallel-only variant was tried (on the theory
   * that a single PERPENDICULAR crossing is normal, tolerated bundle-mate
   * geometry — see `_buildCrossingCostGrid`'s own `perpMates` docblock) and
   * confirmed, via the reported live scenario, to be wrong here: the
   * original (unmodified) router's own extra bend at this exact leg shape
   * is not a phantom artifact in every case — it can be the router's own,
   * real way of avoiding an actual rendered crossing between two lines'
   * approach legs. Relaxing this check to allow perpendicular closeness
   * reintroduced that exact crossing. Keeping this conservative means this
   * short-circuit sometimes declines to fire where a bend genuinely is
   * necessary (see routing.md's own documentation of this fix's real,
   * narrower scope) — but it can never make a rendered result worse than
   * the search's own already-safe result.
   * @param {number[]} a
   * @param {number[]} b
   * @param {string} askingLineId
   * @param {number} askingWidth
   * @returns {boolean}
   * @private
   */
  _pureCrossAxisLegTooCloseToOtherLine(a, b, askingLineId, askingWidth, untrimmed = false) {
    const SAFE_MARGIN = 1; // matches this file's own arcMin convention
    const N = 5;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      if (this._distanceToNearestOtherLineSegment(p, askingLineId, askingWidth, null, untrimmed) < SAFE_MARGIN) return true;
    }
    return false;
  }

  /**
   * True when another line's registered segment runs alongside the cross-axis leg
   * from `a` to `b` (same direction, closer than `lineSpacing` across, overlapping
   * along it): two members of a bundle entry climbing to their lanes at one spot.
   * Untrimmed extents: the climb of a short reverse curve is nearly all corner.
   * @param {number[]} a
   * @param {number[]} b
   * @param {string} askingLineId
   * @param {number} lineSpacing
   * @returns {boolean}
   * @private
   */
  _siblingClimbsAlongside(a, b, askingLineId, lineSpacing) {
    const vertical = a[0] === b[0];
    if (!vertical && a[1] !== b[1]) return false;
    const across = vertical ? 0 : 1;
    const along = vertical ? 1 : 0;
    const lo = Math.min(a[along], b[along]);
    const hi = Math.max(a[along], b[along]);
    for (const seg of this._crossings) {
      if (seg.lineId === askingLineId) continue;
      if (seg.direction !== (vertical ? 'vertical' : 'horizontal')) continue;
      const segAcross = vertical ? seg.x1 : seg.y1;
      if (Math.abs(segAcross - a[across]) >= lineSpacing) continue;
      const segLo = vertical ? Math.min(seg.y1, seg.y2) : Math.min(seg.x1, seg.x2);
      const segHi = vertical ? Math.max(seg.y1, seg.y2) : Math.max(seg.x1, seg.x2);
      if (segHi > lo && segLo < hi) return true;
    }
    return false;
  }

  /**
   * A leg whose endpoints already share a coordinate on one axis, with BOTH
   * hints fully soft (`'geometry'`/`'continuation'` — never a hard
   * `'channel_axis'` lock), is structurally a pure cross-axis correction
   * with no legitimate reason to bend at all — see `_pushBundledApproachLegs`'s
   * own `(nudge, mid)` leg, whose `mid[flow] === nudge[flow]` invariant is
   * exactly this shape. Yet the crossing-avoidance cost grid's cell-based
   * bundle-mate exemptions (`_buildCrossingCostGrid`'s `overlapRegions`/
   * `perpMates`) can mis-fire a phantom penalty against a legitimate co-
   * member's own nearby segment purely from grid-quantization (the same
   * "two quantization functions disagree at a cell edge" class already
   * fixed twice elsewhere in this file via `_taperAliasesRegisteredSegment`,
   * confirmed live on a bundled-corridor config: A* "correctly" detoured
   * sideways and back around a cost landscape that didn't reflect the real
   * geometry, baking in a pointless extra pair of bends). Modifying
   * `_buildCrossingCostGrid`'s exemption formulas directly was tried
   * (multiple variants) and confirmed, via full-suite regression, too
   * pervasively load-bearing to edit safely — see
   * doc/architecture/msd/routing.md's "Cell-Grid vs. Exact-Geometry
   * Tension" section. This is a narrow, purely additive correction
   * instead: for exactly this leg shape, take the direct 2-point line in
   * place of the search result, but only when doing so is still exactly as
   * safe as the search already guarantees (no obstacle crossing, no
   * close-parallel-neighbor conflict) — checked with real float geometry,
   * not grid cells, so no quantization mismatch is possible.
   * @param {object} legReq
   * @param {object} legResult
   * @returns {object} `legResult`, or a straightened replacement
   * @private
   */
  /**
   * The run along a corridor's lane (entry to exit, one axis) is a straight
   * line by definition. Grid search can't always follow it: a lane offset off
   * the grid can sit in a cell that touches an obstacle's clearance band even
   * though the lane itself is clear, and A* then detours round the cell and
   * lands on another line's centre line (two lines drawn on one lane, the
   * bundle-through-a-gap docs example, 2026-11-08). Only when the search
   * result bent, the straight lane crosses no obstacle (exact geometry, not
   * cells) and the detour runs along another line's track where the lane
   * doesn't; any other ride is untouched, so cost comparisons that worked
   * before don't move (see
   * _maybeStraightenPureCrossAxisLeg on why a general channel_axis version
   * was reverted).
   * @param {object} legReq
   * @param {object} legResult
   * @returns {object} `legResult`, or the straight lane
   * @private
   */
  _straightenLaneRide(legReq, legResult) {
    if (!legReq._laneRide || !legResult || legResult.pts.length <= 2) return legResult;
    const a = legReq.a, b = legReq.b;
    if (a[0] !== b[0] && a[1] !== b[1]) return legResult;
    if (a[0] === b[0] && a[1] === b[1]) return legResult;
    if (this._segmentCrossesObstacle(a, b)) return legResult;
    // only to undo a detour that ran along another line's track (a crossing
    // detour is left alone: straightening it changed which candidate wins,
    // trunk-mate-overlap.test.js)
    const overlapOnly = { overlapOnly: true };
    if (this._segmentCrossingPenalty([a, b], legReq.id, overlapOnly) >= this._segmentCrossingPenalty(legResult.pts, legReq.id, overlapOnly)) return legResult;
    return { ...legResult, pts: [a, b] };
  }

  _maybeStraightenPureCrossAxisLeg(legReq, legResult) {
    if (!legResult) return legResult;
    // Deliberately scoped to fully-soft hints only ('geometry'/
    // 'continuation') — a 'channel_axis' generalization (accepting a leg
    // whose single straight-line axis already matches the hint's required
    // axis) was tried and reverted: it measurably changes real cost
    // comparisons (which strategy wins a corridor-vs-plain decision), not
    // just cosmetic shape, regressing diagonal-segment.test.js and 3
    // others. This narrower, soft-hint-only scope never changes a leg
    // that participates in a cost comparison at all — it only ever
    // replaces an already-fully-unconstrained correction's own internal
    // shape.
    const soft = s => s === 'geometry' || s === 'continuation';
    if (!soft(legReq._hintSourceFirst) || !soft(legReq._hintSourceLast)) return legResult;
    const a = legReq.a, b = legReq.b;
    const sameAxis = a[0] === b[0] || a[1] === b[1];
    if (!sameAxis || (a[0] === b[0] && a[1] === b[1])) return legResult;
    if (this._segmentCrossesObstacle(a, b)) return legResult;
    if (this._pureCrossAxisLegTooCloseToOtherLine(a, b, legReq.id, legReq.width)) return legResult;
    return { ...legResult, pts: [a, b] };
  }

  _computeCorridorRouted(stubReq, smart, corridors, rawA = null, rawB = null) {
    const attempt = this._computeCorridorRoutedAttempt(stubReq, smart, corridors, rawA, rawB);
    if (attempt !== RETRY_FORCE_ONLY) return attempt;
    const forceOnly = corridors.filter(c => c.mode === 'force');
    const dropped = corridors.filter(c => c.mode !== 'force').map(c => c.id).join(',');
    lcardsLog.debug(`[RouterCore] Route '${stubReq.id}': corridor chain conflicted with its own mandatory force channel(s); dropped optional corridor(s) [${dropped}], retrying force-only.`);
    return this._computeCorridorRoutedAttempt(stubReq, smart, forceOnly, rawA, rawB);
  }

  /**
   * @param {object} stubReq
   * @param {boolean} smart
   * @param {object[]} corridors
   * @param {number[]|null} [rawA] - the line's TRUE raw anchor (req.a, not
   *   stubReq.a's stub-shifted point) — used only to compute
   *   _chainSideAssignment (Chain-Aware Corridor Lane Consistency, Phase
   *   1), so its own registered chain-side propagation matches what
   *   _mergeOrRegisterTrunk independently computes from the same true
   *   endpoint later (see computePath's own _registerLineSegments call).
   * @param {number[]|null} [rawB] - same, for the true raw destination (req.b)
   * @private
   */
  _computeCorridorRoutedAttempt(stubReq, smart, corridors, rawA = null, rawB = null) {
    const chainChannels = corridors;
    if (!chainChannels.length) return null;
    // Chain-Aware Corridor Lane Consistency, Phase 1/2: this line's own
    // chain-consistent side assignment, computed ONCE per attempt from
    // stable inputs (chain membership + this line's own true raw
    // endpoints — never a lane offset, which is what this computation
    // itself feeds into — see _chainSideAssignment's own docblock).
    // Threaded into every _trunkLaneAssignment call this attempt makes
    // below (_corridorRefPoint's look-ahead, _channelCrossingPoints' real
    // entry/exit) so the look-ahead and the real per-corridor decision it's
    // looking ahead FROM can never disagree with each other mid-
    // computation, and recorded on this result's own meta.chainSides so
    // computePath's _registerLineSegments call can register the SAME
    // values this attempt actually rendered with, not silently recompute a
    // possibly-different one later.
    const chainSides = this._chainSideAssignment(chainChannels, stubReq.id, rawA, rawB);
    // A force channel is mandatory by definition (user-authored, always
    // honored regardless of cost — see computePath's hasForceChannels
    // branch, which uses this candidate unconditionally with no
    // alternative to fall back to) — never reject one for landing inside
    // an obstacle or for a self-crossing shape that's genuinely its own;
    // that's a config issue for the user to resolve, not something to
    // silently override. This `hasForceChannel` flag is chain-wide (true if
    // ANY member is force) and is used below only to decide, at each hard-
    // reject site, between three outcomes: a pure force-only chain (every
    // member is force) never rejects; a pure prefer/trunk chain (no force
    // member at all) rejects exactly as before; a MIXED chain whose fault
    // traces to a specific NON-force member returns RETRY_FORCE_ONLY (see
    // _computeCorridorRouted's wrapper) instead of either silently
    // tolerating the fault (the old, chain-wide-exempt bug — a non-force
    // leg or the tail leg backtracking through an already-visited channel's
    // band was tolerated purely because some OTHER member happened to be
    // force) or rejecting the whole candidate including its mandatory
    // member.
    const hasForceChannel = chainChannels.some(c => c.mode === 'force');

    // Prospective bundle-mate exemption: while routing TOWARD a corridor,
    // crossing penalties from that corridor's own occupants must not apply
    // — reaching an outer lane legitimately crosses the inner lanes
    // (that's how a real raceway works), and penalizing those crossings
    // made A* sneak AROUND the end of the occupants' registered runs
    // instead (confirmed: a joiner's approach leg detoured sideways past
    // the trunk's own flow start, polluting the trunk's bounds with the
    // detour). _buildCrossingCostGrid's own membership-based exemption
    // can't cover this — on a line's FIRST join evaluation it isn't a
    // member yet.
    //
    // Passed as the CHANNEL/trunk ids being chained through (not a flat
    // set of occupant line ids, resolved inside _buildCrossingCostGrid
    // instead) so the exemption can be scoped to that trunk's own
    // registered bounds, not blanket per-occupant-line — otherwise it
    // silently applies to every OTHER leg built from the same legBase too,
    // including the TAIL leg (departure from the corridor toward this
    // line's own true destination, past the corridor's own bounds
    // entirely — nothing left to "legitimately cross"). Confirmed as a
    // real, reported bug: a line's tail leg, built from this same
    // legBase, was fully exempt from a corridor occupant's entirely
    // unrelated, far-away segment for its WHOLE remaining journey, purely
    // because that occupant happened to be a member of the trunk this
    // line joined earlier in its route — see _buildCrossingCostGrid's own
    // docblock for the matching fix on its membership-derived exemption.
    const legBase = chainChannels.length
      ? { ...stubReq, _crossingExemptChanIds: chainChannels.map(c => c.id).sort() }
      : stubReq;

    const legs = [];
    // Populated only by _pushBundledApproachLegs's entry-leg call site
    // below (never the tail/departure call at the end of this function) —
    // see _buildBundleEntryReverseCurves for how this feeds the reverse-
    // curve construction used at a bundle's channel-entry corners.
    const bundleEntryHints = [];
    let cursor = stubReq.a;
    // Every point that is a REAL, meaningful crossing along this chain —
    // a channel's own entry/exit (from _channelCrossingPoints) and the
    // two ends of the whole chained route (stubReq.a/.b). Collected by
    // coordinate, not by which hint string happens to be attached to
    // whichever leg touches the point: _pushBundledApproachLegs's own
    // interior 'nudge'/'mid' correction points are explicitly documented
    // as NOT real edge-crossings, yet the leg departing FROM 'mid' is
    // still given a 'channel_axis' hint on that side purely to steer that
    // leg's own search direction toward the channel's flow axis — using
    // hint-source alone to decide "must this point survive?" would
    // wrongly protect 'mid' too (confirmed: a real reversal at exactly
    // such a point was missed this way before this was reworked to track
    // geometric role instead of hint string). See
    // _collapseSoftLegReversals for how this set is used.
    const mandatoryPoints = new Set([this._ptKey(stubReq.a), this._ptKey(stubReq.b)]);
    // Mirrors entryAlreadyInside on the OTHER boundary: true when the
    // previous channel's exit point didn't actually move from its own
    // depart reference (already inside that channel's span), meaning the
    // leg departing FROM it is fundamentally a cross-axis-only move too.
    let prevExitAlreadyInside = false;
    // Mirrors continuationDir/horizontal (computed per-iteration below for
    // the ENTRY side) but held across iterations for the DEPARTURE side:
    // the direction+axis the PREVIOUS channel's own entry->exit crossing
    // just traveled, so the leg departing from that exit (when
    // prevExitAlreadyInside left it with no real flow-axis distance to
    // anchor a channel_axis lock to) still has a known "don't immediately
    // reverse" guarantee instead of bare, fully unconstrained 'geometry'.
    let prevChannelDir = 0;
    let prevChannelHorizontal = false;
    let lastLaneIndex = 0;
    let lastLaneCount = 1;
    let lastLineSpacing = 0;
    for (let k = 0; k < chainChannels.length; k++) {
      const chan = chainChannels[k];
      const next = chainChannels[k + 1];
      // The next corridor's own OFFSET entry, not its raw geometric
      // midpoint — see _corridorRefPoint. Using the raw midpoint here can
      // clamp THIS corridor's exit to its own flow boundary even when the
      // next corridor's real (lane-offset) entry sits well inside that
      // boundary, producing a needless overshoot-to-the-boundary then
      // backtrack (a true 180-degree reversal on the same axis, not a real
      // corner — confirmed rendering as a degenerate zero-length
      // corner-rounding arc).
      const nextRef = next ? this._corridorRefPoint(next, stubReq.id, chainSides) : stubReq.b;
      // null for k===0 (arriving from the raw anchor stub, not a previous
      // channel in this chain — see _channelCrossingPoints' own taper-gate
      // comment for why that case is deliberately left alone); otherwise
      // the actual previous channel's own flow axis, already tracked here
      // for the continuation-hint machinery below.
      const approachAxisHorizontal = k > 0 ? prevChannelHorizontal : null;
      const { entry, exit, horizontal, entryAlreadyInside, exitAlreadyInside, laneIndex, laneCount, lineSpacing } = this._channelCrossingPoints(chan, cursor, nextRef, stubReq.id, stubLengthFor(legBase), approachAxisHorizontal, chainSides);
      // Reject this whole candidate chain outright if a trunk's own
      // lane-offset entry/exit lands strictly inside an obstacle — see
      // _pointInsideObstacle's own comment. This is a hard rejection, not
      // a detour-and-continue: the boundary itself is the problem, not the
      // path leading to it, and _computeGrid's own goal-cell exemption
      // would otherwise let a leg cut straight through to reach it anyway.
      // computePath's own corridor-vs-plain (and solo-trunk-vs-solo-trunk)
      // comparison already treats a null candidate as simply unavailable,
      // falling back to whichever OTHER candidate remains — exactly the
      // right behavior here, since the plain route is fully obstacle-aware
      // on its own.
      //
      // Three-way branch (mirrors the self-intersect check below): `chan`
      // itself being force is never rejected (mandatory, see this
      // function's own opening comment) — but a NON-force channel's own
      // entry/exit landing in an obstacle must still be rejected even when
      // some OTHER channel elsewhere in the chain happens to be force
      // (hasForceChannel is chain-wide; this specific chan's own fault
      // isn't excused by an unrelated mandatory member). When the chain
      // does have a force member, retry force-only rather than dropping
      // the mandatory channel too.
      if (this._pointInsideObstacle(entry) || this._pointInsideObstacle(exit)) {
        if (chan.mode !== 'force') {
          if (hasForceChannel) return RETRY_FORCE_ONLY;
          return null;
        }
      }
      mandatoryPoints.add(this._ptKey(entry));
      mandatoryPoints.add(this._ptKey(exit));

      // k===0's `from` (cursor) is stubReq.a — the STUB's landing point,
      // not the true raw anchor. _applyCardinalStubs already spent the
      // hard, unconditional "don't reverse this direction" guarantee
      // getting there (computePath:763-765, once, before trunk discovery
      // even runs) — re-propagating the raw 'anchor_side' source here
      // makes every downstream consumer (_computeGrid's reversal-block,
      // _computeManhattan's stub+elbow construction) treat this inner
      // correction leg as if it still needed that same hard guarantee,
      // even when a discovered trunk's real lane-offset entry requires a
      // short, legitimate step back toward (or past) the stub point.
      // Downgraded to 'anchor_stub': _computeGrid still hard-blocks the
      // exact reversal for this source too (a soft cost-penalty version
      // was tried and reverted — it let A* choose genuinely unnecessary
      // reversals whenever grid quantization made one look marginally
      // cheaper). What actually changes for 'anchor_stub' vs 'anchor_side'
      // is the FALLBACK when that hard block leaves no path: the
      // corridor-routed leg loop (below) retries via _computeGrid again
      // with the source relaxed to 'geometry' — still obstacle-aware,
      // unlike _computeManhattan — before ever falling to Manhattan.
      // Confirmed as a real bug: a line whose bundled entry point fell
      // between its raw anchor and its own stub reach produced a same-axis
      // 180-degree reversal that the un-downgraded hard block simply had
      // no valid non-reversing shape to return for.
      // When entry sits exactly at the approach's own flow coordinate
      // (entryAlreadyInside), the approach leg used to get a bare
      // 'geometry' hint — fully unconstrained, including on its own LAST
      // move into `entry`. That leg's own A* search has zero visibility
      // into the fact that the VERY NEXT leg (entry->exit, immediately
      // following) needs to continue in a specific, already-known
      // direction — so an obstacle detour elsewhere in this same leg can
      // arrive at `entry` from whichever side is locally cheapest,
      // including the exact wrong one, producing a same-axis reversal
      // right at `entry` (mandatory, so the post-hoc collapse backstop
      // correctly refuses to touch it). Confirmed as a real, reported bug
      // (both in a higher-line-count stress scenario and, later, in this
      // exact turnaround-regression config once an unrelated obstacle-grid
      // fix shifted which cells were blocked). Fixed the same SAFE way
      // attach_side/attach_stub already do — a hard block on ONLY the
      // exact reversal of a known direction, never the full axis — using
      // the entry->exit crossing's own already-known flow direction as
      // that reference, instead of CARDINAL_DIR[someSide]. A soft,
      // cost-based version of this was deliberately not attempted: this
      // exact class of fix (soft penalty on a directional preference) was
      // already tried elsewhere this session and reverted for letting A*
      // choose genuinely unnecessary reversals under grid quantization.
      //
      // continuationDir is carried as SUPPLEMENTARY info on the hint
      // regardless of entryAlreadyInside, not just used to pick the
      // top-level hint source: the !entryAlreadyInside case still uses the
      // full 'channel_axis' axis-lock as its PRIMARY guarantee (stronger
      // than a reversal-only block, kept wherever it's actually
      // satisfiable) — but that axis-lock has its own, EARLIER degenerate-
      // axis relief (this session's own channel_axis fix: when this leg's
      // raw endpoints already share the required axis's coordinate, the
      // lock is unconditionally dropped to avoid an unsatisfiable, forced
      // detour). Confirmed as a real, reported bug: exactly that relief
      // firing left an 'channel_axis'-sourced arrival with ZERO actual
      // constraint (same as bare 'geometry'), reproducing the identical
      // wrong-side-approach reversal the entryAlreadyInside branch below
      // was built to prevent. continuationDir is the fallback _computeGrid
      // reaches for the moment the axis-lock relieves itself, so the
      // narrower "don't reverse" guarantee still holds either way.
      const continuationFlowIdx = horizontal ? 0 : 1;
      const continuationDir = Math.sign(exit[continuationFlowIdx] - entry[continuationFlowIdx]);
      const entryHint = !entryAlreadyInside
        ? { source: 'channel_axis', horizontal, continuationDir }
        : (continuationDir !== 0
          ? { source: 'continuation', continuationDir, horizontal }
          : { source: 'geometry' });
      this._pushBundledApproachLegs(legs, legBase, cursor, entry, horizontal, laneIndex, laneCount, lineSpacing,
        k === 0
          ? { source: stubReq._hintSourceFirst === 'anchor_side' ? 'anchor_stub' : stubReq._hintSourceFirst, mode: stubReq.modeHint, anchorSide: stubReq.anchorSide }
          : (prevExitAlreadyInside
            ? (prevChannelDir !== 0 ? { source: 'continuation', continuationDir: prevChannelDir, horizontal: prevChannelHorizontal } : { source: 'geometry' })
            : { source: 'channel_axis', horizontal: chainChannels[k - 1].direction === 'horizontal', continuationDir: prevChannelDir }),
        entryHint, chan, bundleEntryHints);
      const rideLeg = this._buildLegRequest(legBase, entry, exit,
        { source: 'channel_axis', horizontal },
        { source: 'channel_axis', horizontal });
      // the run along the lane itself: see _straightenLaneRide
      rideLeg._laneRide = true;
      legs.push(rideLeg);
      const approachFrom = cursor;
      cursor = exit;
      prevExitAlreadyInside = exitAlreadyInside;
      // Sticky across a degenerate (zero-length, entry===exit) crossing:
      // that channel's OWN continuationDir is 0 (no real direction to
      // derive from its own crossing), but the line still had to arrive
      // there travelling SOME direction — carrying the last known REAL
      // direction forward (rather than resetting to "no guarantee") lets
      // a chain of several degenerate hops in a row still protect the
      // eventual departure. Confirmed as a real, reported bug: a 3-hop
      // chain's middle crossing was fully degenerate, silently discarding
      // all continuation info and reproducing the exact reversal this
      // whole mechanism exists to prevent.
      if (continuationDir !== 0) {
        prevChannelDir = continuationDir;
        prevChannelHorizontal = horizontal;
      } else if (k === 0) {
        // The above "carry the last known direction forward" has no prior
        // channel to carry FROM when the very FIRST channel in the chain is
        // itself the degenerate one — prevChannelDir silently stayed at its
        // initial 0, leaving the NEXT leg's own departure with zero
        // reversal protection. But a real direction IS available here: the
        // approach leg's own arrival into `entry` (from `approachFrom`,
        // this channel's own cursor before it got reassigned to `exit`) —
        // hard-blocked to land via a genuine axis-aligned move by
        // `_pushBundledApproachLegs`'s own entryHint just above, so its
        // sign is a real, known fact, not a guess. Confirmed as a real,
        // live bug: a line chaining through two prefer channels, the first
        // of which crossed at its own boundary with zero real span (a
        // corridor whose bounds don't reach the line's own flow-axis
        // range), rendered a same-axis reversal departing the very next
        // channel — overshooting back the way it just came before
        // continuing on, structurally identical to every other
        // "degenerate axis relief left zero protection" bug already fixed
        // elsewhere in this file, just for the FIRST hop specifically.
        const arrivalDir = Math.sign(entry[continuationFlowIdx] - approachFrom[continuationFlowIdx]);
        if (arrivalDir !== 0) {
          prevChannelDir = arrivalDir;
          prevChannelHorizontal = horizontal;
        }
      }
      lastLaneIndex = laneIndex;
      lastLaneCount = laneCount;
      lastLineSpacing = lineSpacing;
    }
    // Mirrors the k===0 downgrade above: `to` here is stubReq.b, the
    // arrival stub's landing point, not the true raw attach point.
    const lastChan = chainChannels[chainChannels.length - 1];
    this._pushBundledApproachLegs(legs, legBase, cursor, stubReq.b, lastChan.direction === 'horizontal', lastLaneIndex, lastLaneCount, lastLineSpacing,
      prevExitAlreadyInside
        ? (prevChannelDir !== 0 ? { source: 'continuation', continuationDir: prevChannelDir, horizontal: prevChannelHorizontal } : { source: 'geometry' })
        : { source: 'channel_axis', horizontal: lastChan.direction === 'horizontal', continuationDir: prevChannelDir },
      { source: stubReq._hintSourceLast === 'attach_side' ? 'attach_stub' : stubReq._hintSourceLast, mode: stubReq.modeHintLast, attachSide: stubReq.attachSide }, lastChan);

    let pts = [];
    let totalIterations = 0;
    for (const legReq of legs) {
      // Declared without an initializer (matching computePath's own
      // result variable) so TS infers a union across every possible
      // assignment below instead of narrowing to _computeGrid's return
      // shape alone, which doesn't structurally match _computeManhattan's.
      let legResult;
      legResult = this._computeGrid(legReq);
      if (smart && legResult) legResult = this._refineSmart(legReq, legResult);
      legResult = this._maybeStraightenPureCrossAxisLeg(legReq, legResult);
      legResult = this._straightenLaneRide(legReq, legResult);
      // A null result for a leg carrying 'anchor_stub'/'attach_stub' means
      // the hard reversal-block correctly rejected the ONLY direction A*
      // was willing to consider first/last — but this leg's start/end is
      // already a resolved stub, not the raw anchor (see the k===0/last-leg
      // hint downgrade above), so a short reversal really is a legitimate
      // correction here, not a visible backtrack into the source box.
      // Retry through _computeGrid again (NOT straight to _computeManhattan
      // below) with those sources relaxed to 'geometry' — _computeGrid is
      // still obstacle-aware, _computeManhattan never is. Confirmed as a
      // real bug the naive alternative (falling straight to
      // _computeManhattan's own softened elbow construction) caused: for a
      // leg that also needed to route around an obstacle, the non-
      // obstacle-aware Manhattan fallback drew a straight line directly
      // through it. This retry only ever fires when the hard attempt
      // genuinely failed — a leg that already finds a valid non-reversing,
      // obstacle-avoiding path (the common case) is completely unaffected.
      if (!legResult && (legReq._hintSourceFirst === 'anchor_stub' || legReq._hintSourceFirst === 'attach_stub' || legReq._hintSourceLast === 'anchor_stub' || legReq._hintSourceLast === 'attach_stub')) {
        const relaxedLegReq = {
          ...legReq,
          _hintSourceFirst: (legReq._hintSourceFirst === 'anchor_stub' || legReq._hintSourceFirst === 'attach_stub') ? 'geometry' : legReq._hintSourceFirst,
          _hintSourceLast: (legReq._hintSourceLast === 'anchor_stub' || legReq._hintSourceLast === 'attach_stub') ? 'geometry' : legReq._hintSourceLast
        };
        legResult = this._computeGrid(relaxedLegReq);
        if (smart && legResult) legResult = this._refineSmart(relaxedLegReq, legResult);
      }
      if (!legResult) {
        legResult = this._computeManhattan(legReq);
        // _computeManhattan is never obstacle-aware (see this loop's own
        // comment above) — reached here only when BOTH the hard attempt and
        // the relaxed 'geometry' retry through the still-obstacle-aware
        // _computeGrid failed to find any path at all, which normally means
        // there's nothing left to check (no valid grid path existed
        // either way). But a leg's endpoints here are corridor cursor/entry
        // points, not necessarily a line's own true anchor/attach — and
        // those can end up geometrically inside an UNRELATED obstacle after
        // a trunk's registered position shifts (e.g. via corner-room
        // refinement moving where OTHER lines chaining through it must
        // land), a configuration _computeGrid's own goal-cell exemption
        // wasn't designed for (see _pointInsideObstacle's own docblock).
        // Confirmed as a real, live regression: this exact situation
        // rendered a line straight through a control it had correctly
        // avoided before. Reject the whole corridor candidate — mirroring
        // this function's own entry/exit _pointInsideObstacle check above —
        // rather than accept a known-bad Manhattan segment; computePath's
        // corridor-vs-plain comparison falls back to the plain route, which
        // has no such dependency on this trunk's shifted position.
        for (let li = 1; li < legResult.pts.length; li++) {
          if (this._segmentCrossesObstacle(legResult.pts[li-1], legResult.pts[li])) return null;
        }
      }
      totalIterations += legResult.meta?.grid?.iterations || 0;
      const legPts = legResult.pts;
      if (!pts.length) {
        pts.push(...legPts);
      } else {
        const last = pts[pts.length - 1];
        const startIdx = (legPts[0][0] === last[0] && legPts[0][1] === last[1]) ? 1 : 0;
        pts.push(...legPts.slice(startIdx));
      }
    }
    // Generalized version of computePath's own outer stub-splice collapse
    // (see its comment for the full rationale and the obstacle-crossing
    // guard's own history): every leg here is pathfound independently, so
    // a reversal can in principle appear at ANY splice between two legs,
    // not just the outermost stub boundary — this session found and
    // patched several distinct mechanisms that could produce one (see
    // this file's other comments referencing 'anchor_stub'/'attach_stub'),
    // and there is no way to prove no further mechanism exists. Rather
    // than keep chasing individual causes, collapse any reversal found at
    // a point that isn't one of this chain's real crossings (mandatoryPoints,
    // built above from each channel's own entry/exit and the chain's own
    // two ends — NOT from leg hint-source strings, which are ambiguous:
    // _pushBundledApproachLegs's own interior 'mid' correction point
    // carries a 'channel_axis' hint on its departure side purely to steer
    // that leg's search direction, even though the point itself is
    // explicitly documented as not a real edge-crossing — confirmed this
    // matters: an early hint-string-based version of this backstop missed
    // exactly this shape of reversal), and never when the direct
    // replacement segment would cross an obstacle.
    pts = this._collapseSoftLegReversals(pts, mandatoryPoints);
    pts = this._compactPolyline(pts);

    // Reject the whole candidate if its own legs cross each other — see
    // _polylineSelfIntersects' own docblock for the full bug writeup.
    // Three-way branch (mirrors the entry/exit _pointInsideObstacle check
    // above), scoped to WHICH segments are actually exempt rather than the
    // whole chain: a segment only gets to skip the reject when BOTH sides
    // of the crossing are fully contained within some force channel's own
    // bounds (_segmentInsideChannelBounds) — i.e. the crossing is
    // attributable to a force channel's own necessary shape, not to an
    // optional (prefer) leg or the tail leg riding along beside it.
    // Confirmed as a real, reported bug: hasForceChannel used to gate this
    // whole check chain-wide, so a MIXED force+prefer chain silently
    // tolerated the prefer leg (or the tail leg toward attach_to)
    // backtracking through an already-visited channel's own band, purely
    // because some OTHER channel in the chain happened to be force.
    const forceChans = chainChannels.filter(c => c.mode === 'force');
    const isForceOwned = (i) => forceChans.some(fc => this._segmentInsideChannelBounds(pts[i - 1], pts[i], fc));
    const isExempt = forceChans.length ? (i, j) => isForceOwned(i) && isForceOwned(j) : null;
    if (this._polylineSelfIntersects(pts, isExempt)) {
      if (forceChans.length === 0) return null; // no force channel at all — unchanged behavior
      if (forceChans.length < chainChannels.length) return RETRY_FORCE_ONLY; // mixed chain — drop the optional member(s), retry force-only
      // else: every channel in the chain is force — a pure force chain must
      // never hard-fail on its own necessary shape (mirrors the entry/exit
      // check's own unconditional exemption above) — fall through.
    }

    // Reporting only — geometry already guaranteed by leg construction.
    // _corridorDelta (not _channelDelta) because a discovered trunk is
    // never present in this._channels, so _channelDelta (which filters
    // this._channels by req.channels) could never see it — this is the
    // one piece of the routing pipeline that actually needs to know about
    // trunks that aren't config-sourced channels.
    const channelInfo = this._corridorDelta(pts, chainChannels, stubReq.id);
    const bendW = (this.config?.cost_defaults?.bend ?? 10);
    const proxW = (this.config?.cost_defaults?.proximity ?? 4);
    const { penalty: proxPenalty } = this._segmentProximityPenalty(pts, stubReq.clearance, stubReq.proximity, proxW);
    return {
      d: this._polylineToPath(pts),
      pts,
      meta: {
        strategy: 'corridor-routed',
        cost: this._costComposite(pts, bendW, proxW, proxPenalty, channelInfo.delta),
        segments: pts.length - 1,
        bends: Math.max(0, pts.length - 2),
        grid: { iterations: totalIterations },
        chainChannels: chainChannels.map((c, i) => ({ id: c.id, mode: c.mode, leg: i })),
        chainSides,
        bundleEntryHints,
        channel: {
          mode: channelInfo.mode,
          insidePx: channelInfo.inside,
          outsidePx: channelInfo.outside,
          coveragePct: Number((channelInfo.coverage * 100).toFixed(1)),
          deltaCost: channelInfo.delta,
          forcedOutside: channelInfo.forcedOutside
        }
      }
    };
  }

  /**
   * route: 'direct' (and the middle run of 'angled', between its side
   * stubs) — a literal 2-point straight line, no elbow, no
   * obstacle avoidance, matching its own documentation (LineOverlay docs /
   * Studio UI both describe it this way — before this method existed,
   * 'direct' fell through to _computeManhattan and got the same elbow shape
   * as every other unrecognized mode).
   * @param {object} req - Route request
   */
  _computeDirect(req, strategy = 'direct') {
    const pts = [req.a, req.b];
    return {
      d: this._polylineToPath(pts),
      pts,
      meta: { strategy, cost: this._costSimple(pts), segments: 1, bends: 0 }
    };
  }

  /**
   * Manhattan routing supporting independent first and last segment hints.
   * @param {object} req - Route request with modeHint and modeHintLast
   */
  _computeManhattan(req) {
    const [x1, y1] = req.a;
    const [x2, y2] = req.b;
    const firstMode = (req.modeHint === 'yx') ? 'yx' : 'xy';
    const lastMode  = (req.modeHintLast === 'yx') ? 'yx' : 'xy';

    // anchor_side/attach_side ('left'/'right'/'top'/'bottom') carry a real
    // outward direction, unlike modeHint/modeHintLast which only ever
    // preserve an axis ('xy'/'yx') — 'left' means "depart/arrive from the
    // left", not just "this segment is horizontal". Only apply when the hint
    // actually came from anchor_side/attach_side (not an explicit
    // route_hint/route_hint_last override or the geometry fallback below),
    // so every other case keeps behaving exactly as before.
    // 'anchor_stub'/'attach_stub' (see _computeCorridorRouted's k===0 hint
    // downgrade) carry the same direction preference but are NOT the true
    // raw anchor/attach point — this leg's own start/end is already a
    // resolved stub. anchorHard/attachHard distinguish the two below, for
    // the degenerate-elbow bailout.
    const anchorDir = (req._hintSourceFirst === 'anchor_side' || req._hintSourceFirst === 'anchor_stub') ? CARDINAL_DIR[req.anchorSide] : null;
    const attachDir = (req._hintSourceLast === 'attach_side' || req._hintSourceLast === 'attach_stub') ? CARDINAL_DIR[req.attachSide] : null;
    const anchorHard = req._hintSourceFirst === 'anchor_side';
    const attachHard = req._hintSourceLast === 'attach_side';

    let pts;
    if (anchorDir || attachDir) {
      const p1 = [x1,y1], p2 = [x2,y2];

      // Try the plain lastMode-only elbow first (no stub at all) — for many
      // geometries it already departs/arrives the correct way on its own
      // (e.g. the anchor and target just happen to already be offset in the
      // right direction), and using it directly gives corner rounding the
      // full natural segment length to work with. Forcing a stub on top
      // unconditionally would only shorten that, or worse — if the natural
      // offset is smaller than the stub length, force an unwanted overshoot.
      const naturalElbow = lastMode === 'xy' ? [x2, y1] : [x1, y2];
      const matchesDir = (from, to, dir) => {
        const axisIsX = dir[0] !== 0;
        const delta = axisIsX ? (to[0] - from[0]) : (to[1] - from[1]);
        const wantSign = axisIsX ? dir[0] : dir[1];
        return Math.sign(delta) === Math.sign(wantSign);
      };
      const firstLegOk = !anchorDir || matchesDir(p1, naturalElbow, anchorDir);
      // Arrival should continue in the OPPOSITE direction of attachDir's own
      // outward normal (inward, toward the real endpoint) — same convention
      // as the A* hint bias's sign fix above.
      const lastLegOk = !attachDir || matchesDir(naturalElbow, p2, [-attachDir[0], -attachDir[1]]);

      if (firstLegOk && lastLegOk) {
        pts = [p1, naturalElbow, p2];
      } else {
        // Natural elbow departs/arrives the wrong way — fall back to fixed
        // lead-out/lead-in stub segments in the correct direction, without
        // which firstMode was computed but never consulted (below), so the
        // elbow shape came from lastMode alone: a line could ride back along
        // its own source box's edge, and only the *axis* (not the side) of
        // its final approach into the target was guaranteed.
        const stubLength = cardinalStubLengthFor(req, this._resolvedGridResolution());
        // Same two-step clamp as _applyCardinalStubs (grid/smart) — edge
        // first, then shorten either stub that would land past the OTHER
        // stub's own resolved position (see _noOvershootStub).
        const anchorFull = anchorDir ? this._clampStubLength(stubLength, anchorDir, p1) : stubLength;
        const attachFull = attachDir ? this._clampStubLength(stubLength, attachDir, p2) : stubLength;
        const p1sFull = anchorDir ? [x1 + anchorDir[0]*anchorFull, y1 + anchorDir[1]*anchorFull] : p1;
        const p2sFull = attachDir ? [x2 + attachDir[0]*attachFull, y2 + attachDir[1]*attachFull] : p2;
        const anchorStubLen = anchorDir ? this._noOvershootStub(anchorFull, anchorDir, p1, p2sFull) : stubLength;
        const attachStubLen = attachDir ? this._noOvershootStub(attachFull, attachDir, p2, p1sFull) : stubLength;
        const p1s = anchorDir ? [x1 + anchorDir[0]*anchorStubLen, y1 + anchorDir[1]*anchorStubLen] : p1;
        const p2s = attachDir ? [x2 + attachDir[0]*attachStubLen, y2 + attachDir[1]*attachStubLen] : p2;

        // There are only two possible single-bend elbows connecting p1s to
        // p2s — bend at (p2s.x, p1s.y) or at (p1s.x, p2s.y). Bend continues
        // the departure stub's own axis first (if present), else arrives via
        // the arrival stub's axis last — same convention the lastMode-only
        // logic above used, just correctly directional now.
        const elbowA = [p2s[0], p1s[1]]; // p1s -> elbowA is horizontal
        const elbowB = [p1s[0], p2s[1]]; // p1s -> elbowB is vertical
        let elbow = anchorDir
          ? (anchorDir[0] !== 0 ? elbowA : elbowB)
          : (attachDir[0] !== 0 ? elbowB : elbowA);

        // If p1s and p2s are already closer together (in the departure axis)
        // than stubLength pushed past, "continue the departure axis"
        // overshoots past the target and has to reverse back to reach it —
        // e.g. anchor_side:left with a target only slightly to the left:
        // continuing further left past a large stub, then reversing right,
        // is worse than just turning immediately. Swap elbows in that case.
        if (anchorDir) {
          const axisIsX = anchorDir[0] !== 0;
          const legDelta = axisIsX ? (elbow[0] - p1s[0]) : (elbow[1] - p1s[1]);
          const wantSign = axisIsX ? anchorDir[0] : anchorDir[1];
          if (legDelta !== 0 && Math.sign(legDelta) !== Math.sign(wantSign)) {
            elbow = elbow === elbowA ? elbowB : elbowA;
          }
        } else if (attachDir) {
          // Symmetric check for the attachDir-only case: the elbow->p2s leg
          // should move in the direction attachDir's fixed final stub will
          // then continue (inward, opposite attachDir's own outward normal)
          // — else the path arrives at the elbow already past p2s and has
          // to reverse into the fixed stub.
          const axisIsX = attachDir[0] !== 0;
          const legDelta = axisIsX ? (p2s[0] - elbow[0]) : (p2s[1] - elbow[1]);
          const wantSign = axisIsX ? -attachDir[0] : -attachDir[1];
          if (legDelta !== 0 && Math.sign(legDelta) !== Math.sign(wantSign)) {
            elbow = elbow === elbowA ? elbowB : elbowA;
          }
        }

        // Degenerate-and-soft bailout: when p1s/p2s already share a
        // coordinate (e.g. this leg's start is already at its own
        // viewBox-edge stub limit, so its stub length collapsed to 0),
        // BOTH candidate elbows coincide with p1s or p2s — there is no
        // non-degenerate detour this construction can produce, and the
        // anti-reversal swap above has nothing real to swap to. For a
        // HARD anchor/attach (the true raw-anchor case), keep today's
        // behavior: the raw (possibly reversed) segment is still the
        // correct output, since the hard guarantee has nowhere else to
        // come from. For a SOFT source (this leg's start/end is already a
        // resolved stub, not a raw anchor — see anchorHard/attachHard
        // above), abandon this construction and fall through to the same
        // plain, direction-agnostic elbow used below when neither
        // anchorDir nor attachDir applies at all. Confirmed as the actual
        // fix for a real reversal: a corridor-approach leg whose start was
        // already stub-clamped to zero remaining room produced exactly
        // this degenerate shape, and the raw reversed 2-point segment fell
        // out untouched.
        const elbowDegenerate =
          (elbow[0] === p1s[0] && elbow[1] === p1s[1] && !anchorHard) ||
          (elbow[0] === p2s[0] && elbow[1] === p2s[1] && !attachHard);
        if (elbowDegenerate) {
          if (x1 === x2 || y1 === y2) {
            pts = [[x1, y1], [x2, y2]];
          } else if (lastMode === 'xy') {
            pts = [[x1, y1], [x2, y1], [x2, y2]];
          } else {
            pts = [[x1, y1], [x1, y2], [x2, y2]];
          }
        } else {
          const raw = [p1, p1s, elbow, p2s, p2];
          pts = raw.filter((pt,i) => i === 0 || pt[0] !== raw[i-1][0] || pt[1] !== raw[i-1][1]);
          if (pts.length < 2) pts = [p1, p2];
        }
      }
    } else if (x1 === x2 || y1 === y2) {
      pts = [[x1,y1],[x2,y2]];
    } else {
      // We honor lastMode for the final segment orientation.
      // lastMode = 'xy' => final segment is along Y (because order x then y)
      // lastMode = 'yx' => final segment is along X.
      if (lastMode === 'xy') {
        // Final vertical => elbow shares x2, start y1
        pts = [[x1,y1],[x2,y1],[x2,y2]];
      } else {
        // lastMode === 'yx' final horizontal => elbow shares y2, start x1
        pts = [[x1,y1],[x1,y2],[x2,y2]];
      }
      // If explicit first hint conflicts, we could insert an intermediate elbow (optional)
      // For now, we accept 3-point L shape determined by lastMode.
    }
    const d = this._polylineToPath(pts);
    return {
      d,
      pts,
      meta: {
        strategy: 'manhattan-basic',
        cost: this._costSimple(pts),
        segments: pts.length - 1,
        bends: Math.max(0, pts.length - 2),
        hint: {
          first: req.modeHint,
            last: req.modeHintLast,
          sourceFirst: req._hintSourceFirst,
          sourceLast: req._hintSourceLast
        }
      }
    };
  }

  _polylineToPath(pts) {
    if (!pts.length) return '';
    let p = `M${pts[0][0]},${pts[0][1]}`;
    for (let i=1;i<pts.length;i++) {
      p += ` L${pts[i][0]},${pts[i][1]}`;
    }
    return p;
  }

  _costSimple(pts) {
    let dist = 0;
    for (let i=1;i<pts.length;i++) {
      const dx = pts[i][0]-pts[i-1][0];
      const dy = pts[i][1]-pts[i-1][1];
      dist += Math.abs(dx)+Math.abs(dy);
    }
    const bends = Math.max(0, pts.length-2);
    const bendWeight = (this.config?.cost_defaults?.bend ?? 10);
    return dist + bends * bendWeight;
  }

  _costComposite(pts, bendsWeight, proximityWeight, proximityPenalty, channelDelta = 0) {
    // distance + bendsWeight*bends + proximityWeight*penalty
    let dist = 0;
    for (let i=1;i<pts.length;i++) {
      dist += Math.abs(pts[i][0]-pts[i-1][0]) + Math.abs(pts[i][1]-pts[i-1][1]);
    }
    // Real bends only — a straight-through interior point (e.g. a
    // mandatory cardinal stub's own landing point, when the route happens
    // to continue in the exact same direction past it) isn't a visible
    // corner and shouldn't be charged bend cost as if it were one.
    // _compactPolyline already implements exactly this distinction
    // (collapses genuinely-redundant collinear points, but preserves a
    // real reversal at the same coordinate, which — unlike a plain
    // pass-through — legitimately IS worse than an ordinary bend) — reused
    // here rather than a second, separately-maintained bend-counting rule.
    // Confirmed as a real, reported discrepancy: a live route's own
    // reported bend count (raw pts.length-2) was one higher than what was
    // visually on screen, because its mandatory stub happened to land
    // exactly on the route's own continuing line.
    const bends = Math.max(0, this._compactPolyline(pts).length - 2);
    return dist + bends * bendsWeight + proximityPenalty * proximityWeight + channelDelta;
  }

  _segmentProximityPenalty(pts, clearance, proximity, proximityWeightRaw) {
    if (!proximity || !this._obstacles.length) return { penalty: 0, detail: [] };
    const band = clearance + proximity;
    let total = 0;
    const detail = [];
    for (let i=1;i<pts.length;i++) {
      const a = pts[i-1], b = pts[i];
      const segPenalty = this._nearestObstacleBandOverlap(a, b, band);
      if (segPenalty > 0) {
        total += segPenalty;
        detail.push({ i, segPenalty });
      }
    }
    return { penalty: total, detail };
  }

  /**
   * Total crossing-avoidance penalty for a FINISHED candidate polyline,
   * counting genuine perpendicular crossings against every OTHER line's
   * registered segments (`this._crossings`) — the post-hoc counterpart to
   * `_buildCrossingCostGrid`'s per-cell A* search bias, weighted by the same
   * `crossing_avoid_bias`. Needed because a route's FINAL reported
   * `meta.cost` (via `_costComposite`) never included this signal: the
   * search-time bias can steer an individual leg's shape away from a
   * crossing when there's room to maneuver, but a corridor "ride this
   * trunk" leg's endpoints are fixed by the trunk itself, so the search often
   * has no alternative shape to choose — and even when it does, the
   * penalty it paid during search was never carried into the final cost
   * used to compare WHOLE CANDIDATE ROUTES against each other (e.g.
   * computePath's corridor-vs-plain, or solo-trunk-A-vs-solo-trunk-B,
   * comparisons). Confirmed as a real bug: a solo-trunk candidate with two
   * genuine line crossings won a cost comparison against a same-length
   * alternative with only one, purely because crossings weren't part of
   * either candidate's compared cost at all.
   *
   * No bundle-mate exemption is needed here (unlike _buildCrossingCostGrid,
   * which steers a whole leg's shape and must not repel true bundle-mates
   * apart) — mates run PARALLEL along a shared trunk lane, and this counts
   * only genuine PERPENDICULAR crossings, so a parallel bundled run can
   * never register as one regardless of membership.
   * Weighted by `cost_defaults.crossing` (default 50), deliberately its OWN
   * constant rather than reusing `crossing_avoid_bias` (the A* search's
   * per-cell steering bias, default 4): that value is tuned to nudge a
   * search that still has room to maneuver, not to meaningfully separate
   * two already-finished ROUTES in a whole-candidate cost comparison —
   * confirmed too weak for that job in the field (a real crossing-count
   * difference of 2 vs 1 moved the comparison by barely 8 units, dwarfed by
   * a much larger corridor-discount gap between the two candidates). A
   * crossing is a discrete, countable defect (this or that many, not a
   * function of how many grid cells wide it happens to render at whatever
   * resolution), so this counts real geometric intersections directly,
   * independent of grid_resolution.
   * @param {number[][]} pts
   * @param {string} askingLineId - never penalize a line for crossing its own registered segments
   * @param {{ overlapOnly?: boolean }} [opts] - overlapOnly: count only runs along another line's track, not crossings
   * @returns {number} pre-weighted penalty, added directly to a cost total (not multiplied further)
   * @private
   */
  _segmentCrossingPenalty(pts, askingLineId, { overlapOnly = false } = {}) {
    if (!this._crossingAvoidEnabled || !this._crossings.length) return 0;
    const weight = Number(this.config?.cost_defaults?.crossing ?? 50);
    // Two different lines' segments running along the exact same coordinate
    // (not perpendicular — this is the branch below that used to
    // unconditionally `continue` on any parallel pair) is never legitimate:
    // genuine bundle-mates on a shared trunk are always offset from each
    // other by a nonzero multiple of trunk_line_spacing (see
    // _trunkLaneAssignment — no two members are ever assigned the same
    // slot), so an EXACT coordinate match between two DIFFERENT lines'
    // registered segments can only mean one line's path happened to land
    // on another's without either being aware of it — an accidental full
    // visual overlap, not intentional bundling. Confirmed as a real,
    // reported bug: a line's own tail leg (departing a discovered trunk
    // toward its own true destination, entirely outside any chainChannels
    // accounting) independently routed straight down another, unrelated
    // line's own registered vertical run for 60+ units — invisible to the
    // perpendicular-only check above, and invisible to the corridor-
    // discount cost model too (the overlapping distance was never
    // "inside" any channel this line was compared against), so nothing in
    // the existing cost model discouraged it at all. Weighted by
    // `cost_defaults.overlap` (default 5/unit — clearly larger than the
    // corridor discount's own 0.5/unit `trunk_bundle_weight` default, so
    // creating an overlap can never be profitable purely to farm a
    // corridor discount elsewhere) rather than the flat per-incident
    // `crossing` weight: unlike a perpendicular crossing (a single point,
    // equally bad regardless of grid quantization), an overlap's severity
    // is directly proportional to how much of the route visibly coincides
    // with another line, so it's weighted per unit of overlapping length.
    const overlapWeight = Number(this.config?.cost_defaults?.overlap ?? 5);
    let penalty = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const vertical = a[0] === b[0];
      if (!vertical && a[1] !== b[1]) continue; // not axis-aligned; shouldn't happen, skip defensively
      const lo = vertical ? Math.min(a[1], b[1]) : Math.min(a[0], b[0]);
      const hi = vertical ? Math.max(a[1], b[1]) : Math.max(a[0], b[0]);
      const fixedCoord = vertical ? a[0] : a[1];
      for (const seg of this._crossings) {
        if (seg.lineId === askingLineId) continue;
        const segVertical = seg.direction === 'vertical';
        if (segVertical !== vertical) {
          if (overlapOnly) continue;
          // Perpendicular — the pre-existing crossing check.
          const segLo = segVertical ? seg.y1 : seg.x1;
          const segHi = segVertical ? seg.y2 : seg.x2;
          const segFixed = segVertical ? seg.x1 : seg.y1;
          if (segFixed > lo && segFixed < hi && fixedCoord > segLo && fixedCoord < segHi) {
            penalty += weight;
          }
          continue;
        }
        // Parallel, same axis — only a real defect when the FIXED
        // coordinate matches exactly (a genuine lane-offset bundle-mate
        // never does, by construction) and the flow-axis ranges actually
        // overlap.
        const segFixed = segVertical ? seg.x1 : seg.y1;
        if (segFixed !== fixedCoord) continue;
        const segLo = segVertical ? seg.y1 : seg.x1;
        const segHi = segVertical ? seg.y2 : seg.x2;
        const overlapLen = Math.min(hi, segHi) - Math.max(lo, segLo);
        if (overlapLen > 0) penalty += overlapLen * overlapWeight;
      }
    }
    return penalty;
  }

  /**
   * True if any two non-adjacent segments of this SAME polyline cross or
   * overlap each other — a self-intersecting loop, always a rendering
   * defect regardless of what produced it. Reuses the identical strict-
   * interior perpendicular-crossing and collinear-overlap tests
   * _segmentCrossingPenalty (immediately above) already established for
   * checking a route against OTHER lines' registered segments — same
   * defect class, checked here against the route's own earlier legs
   * instead. Adjacent segments (sharing a vertex) are skipped: they
   * legitimately touch at a shared corner, never a crossing.
   *
   * Used by _computeCorridorRouted to hard-reject a candidate whose legs
   * — each independently pathfound, with zero awareness of an earlier
   * leg's own geometry in the same chain — cross each other. Confirmed as
   * a real, live bug: a channel discount large enough to win the corridor-
   * vs-plain cost comparison doesn't care whether the winning shape loops
   * back over itself, since nothing else in the cost model has any notion
   * of "this route's own earlier leg" as something to avoid. A reject
   * (not a bigger cost penalty) is deliberate: any finite penalty can in
   * principle be outweighed by a large enough discount elsewhere in the
   * same candidate — precisely the failure mode being fixed — while a
   * hard reject is unconditionally robust, matching this file's own
   * established pattern for structural defects (obstacle-crossing,
   * same-axis reversal, off-viewBox — all hard rejects, never "just cost
   * more").
   * @param {number[][]} pts
   * @param {((i: number, j: number) => boolean)|null} [isExempt] - when provided,
   *   a would-be crossing between segment `i` (pts[i-1]->pts[i]) and
   *   segment `j` (pts[j-1]->pts[j]) is tolerated (not reported) if this
   *   returns true — used by _computeCorridorRouted to scope its force-
   *   channel exemption to the SPECIFIC segments a force channel's own
   *   shape produced, not the whole candidate (see its own call site).
   * @returns {boolean}
   * @private
   */
  _polylineSelfIntersects(pts, isExempt = null) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const vertical = a[0] === b[0];
      if (!vertical && a[1] !== b[1]) continue;
      const lo = vertical ? Math.min(a[1], b[1]) : Math.min(a[0], b[0]);
      const hi = vertical ? Math.max(a[1], b[1]) : Math.max(a[0], b[0]);
      const fixedCoord = vertical ? a[0] : a[1];
      for (let j = 1; j <= i - 2; j++) {
        const c = pts[j - 1], d = pts[j];
        const segVertical = c[0] === d[0];
        const segLo = segVertical ? Math.min(c[1], d[1]) : Math.min(c[0], d[0]);
        const segHi = segVertical ? Math.max(c[1], d[1]) : Math.max(c[0], d[0]);
        const segFixed = segVertical ? c[0] : c[1];
        if (segVertical !== vertical) {
          if (segFixed > lo && segFixed < hi && fixedCoord > segLo && fixedCoord < segHi) {
            if (!isExempt || !isExempt(i, j)) return true;
          }
          continue;
        }
        if (segFixed !== fixedCoord) continue;
        if (Math.min(hi, segHi) - Math.max(lo, segLo) > 0) {
          if (!isExempt || !isExempt(i, j)) return true;
        }
      }
    }
    return false;
  }

  /**
   * True iff BOTH endpoints of the axis-aligned segment a->b fall inside
   * the given channel's own rectangle (inclusive of the boundary — unlike
   * _pointInsideObstacle's strict-interior convention, a force channel's
   * own entry/exit legitimately sit exactly ON the boundary edge by
   * construction). Used by _computeCorridorRouted to classify whether a
   * segment of a finished, already-compacted candidate "belongs" to a
   * given channel, purely from final geometry — deliberately NOT threaded
   * through as per-leg ownership metadata, since _compactPolyline (shared
   * by several call sites, no leg-ownership concept) can legitimately
   * merge a non-channel segment with a channel-owned one at a shared
   * boundary point; re-deriving containment from the final points avoids
   * that ambiguity entirely (a merged segment simply fails full
   * containment, which is the safe direction — never under-detects a real
   * backtrack).
   * @param {number[]} a
   * @param {number[]} b
   * @param {{x1:number,y1:number,x2:number,y2:number}} chan
   * @returns {boolean}
   * @private
   */
  _segmentInsideChannelBounds(a, b, chan) {
    const within = (p) => p[0] >= chan.x1 && p[0] <= chan.x2 && p[1] >= chan.y1 && p[1] <= chan.y2;
    return within(a) && within(b);
  }

  /**
   * True if the axis-aligned segment a->b passes through the interior of
   * any registered obstacle (strict overlap, not merely touching an edge —
   * a segment that only grazes an obstacle's boundary isn't cutting
   * through its rendered area). Used to gate the splice-boundary reversal
   * collapse above: dropping a stub's landing point is only safe when the
   * resulting direct segment doesn't newly cut through an obstacle the
   * original (reversing) path happened to avoid via that very point.
   * @param {number[]} a
   * @param {number[]} b
   * @returns {boolean}
   * @private
   */
  _segmentCrossesObstacle(a, b) {
    if (!this._obstacles.length) return false;
    const vertical = a[0] === b[0];
    if (!vertical && a[1] !== b[1]) return false; // only axis-aligned segments are checked
    const x1 = Math.min(a[0], b[0]), x2 = Math.max(a[0], b[0]);
    const y1 = Math.min(a[1], b[1]), y2 = Math.max(a[1], b[1]);
    for (const ob of this._obstacles) {
      if (vertical) {
        if (a[0] <= ob.x1 || a[0] >= ob.x2) continue;
        if (y2 > ob.y1 && y1 < ob.y2) return true;
      } else {
        if (a[1] <= ob.y1 || a[1] >= ob.y2) continue;
        if (x2 > ob.x1 && x1 < ob.x2) return true;
      }
    }
    return false;
  }

  /**
   * True if point `p` sits strictly inside any registered obstacle
   * (touching a boundary edge doesn't count — matches
   * _segmentCrossesObstacle's own convention). Used to reject a discovered
   * trunk's own entry/exit boundary as a valid corridor candidate:
   * _channelCrossingPoints computes lane-offset positions with zero
   * obstacle awareness (the cross-axis offset is a pure function of lane
   * count/spacing, never checked against what's actually there), and
   * _computeGrid's own goal-cell exemption — built for "a route's TRUE
   * anchor/attach point legitimately sits on its own control's obstacle
   * boundary" — gets applied uniformly to every leg's goal, including an
   * intermediate trunk-crossing point that has nothing to do with the
   * obstacle it happens to land inside. Confirmed as a real, reported
   * defect: a trunk's own lane offset placed a line's crossing point
   * strictly inside a completely unrelated control's box, and the route
   * cut straight through it instead of failing to reach an invalid target.
   * @param {number[]} p
   * @returns {boolean}
   * @private
   */
  _pointInsideObstacle(p) {
    for (const ob of this._obstacles) {
      if (p[0] > ob.x1 && p[0] < ob.x2 && p[1] > ob.y1 && p[1] < ob.y2) return true;
    }
    return false;
  }

  _nearestObstacleBandOverlap(a, b, band) {
    // Axis-aligned segments only
    const vertical = a[0] === b[0];
    const x1 = Math.min(a[0], b[0]);
    const x2 = Math.max(a[0], b[0]);
    const y1 = Math.min(a[1], b[1]);
    const y2 = Math.max(a[1], b[1]);
    let worst = 0;
    for (const ob of this._obstacles) {
      // Quick reject bounding box enlarged by band
      if (x2 < ob.x1 - band || x1 > ob.x2 + band || y2 < ob.y1 - band || y1 > ob.y2 + band) continue;
      let d;
      if (vertical) {
        // Distance from line x=a.x to obstacle horizontal span
        if (a[0] < ob.x1) d = ob.x1 - a[0];
        else if (a[0] > ob.x2) d = a[0] - ob.x2;
        else d = 0;
      } else {
        if (a[1] < ob.y1) d = ob.y1 - a[1];
        else if (a[1] > ob.y2) d = a[1] - ob.y2;
        else d = 0;
      }
      if (d < band) {
        const p = (band - d); // linear penalty (could square later)
        if (p > worst) worst = p;
      }
    }
    return worst;
  }

  /**
   * Normalize channel configurations
   * Supports three channel types: bundling (default), avoiding, waypoint
   * @param {Array} list - Array of channel config objects
   * @returns {Array} Normalized channel objects with validated types
   * @private
   */
  /**
   * Normalize channel configurations from object or array format
   * New model: mode (prefer|avoid|force) replaces type (bundling|avoiding|waypoint)
   * @param {Object|Array} channelsInput - Channels as object {id: config} or array
   * @returns {Array} Normalized channel objects with mode field
   * @private
   */
  _normalizeChannels(channelsInput) {
    // Handle both object format {channel_id: {bounds, mode}} and legacy array format
    let list = [];

    if (!channelsInput) return [];

    if (Array.isArray(channelsInput)) {
      // Legacy array format: [{id, rect, type}]
      list = channelsInput;
    } else if (typeof channelsInput === 'object') {
      // New object format: {channel_id: {bounds, mode, direction}}
      list = Object.entries(channelsInput).map(([id, config]) => ({
        id,
        rect: config.bounds || config.rect,  // Support both 'bounds' and 'rect'
        mode: config.mode,  // 'prefer', 'avoid', or 'force'
        type: config.type,  // Legacy: 'bundling', 'avoiding', 'waypoint'
        direction: config.direction,  // 'horizontal', 'vertical', or 'auto'
        weight: config.weight,
        w: config.w,
        // gap between the lines bundled in it (was dropped here: always 8)
        line_spacing: config.line_spacing,
        discoverable: config.discoverable
      }));
    }

    return list
      .filter(c => c && Array.isArray(c.rect) && c.rect.length === 4)
      .map(c => {
        const [x,y,w,h] = c.rect;

        // Normalize mode: new 'mode' field takes precedence, fallback to legacy 'type'
        let mode = c.mode;
        if (!mode && c.type) {
          // Backwards compatibility: map old type to new mode
          const typeToMode = {
            'bundling': 'prefer',
            'avoiding': 'avoid',
            'waypoint': 'force'
          };
          mode = typeToMode[c.type.toLowerCase()] || 'prefer';
        }
        mode = (mode || 'prefer').toLowerCase();

        // Validate mode
        if (!['prefer', 'avoid', 'force'].includes(mode)) {
          lcardsLog.warn(`[RouterCore] Invalid channel mode '${c.mode}' for channel '${c.id}', defaulting to 'prefer'`);
          mode = 'prefer';
        }

        // Determine direction: explicit or auto-detect from shape
        let direction = (c.direction || 'auto').toLowerCase();
        if (!['horizontal', 'vertical', 'auto'].includes(direction)) {
          direction = 'auto';
        }

        if (direction === 'auto') {
          // Auto-detect: wide = horizontal, tall = vertical
          direction = w >= h ? 'horizontal' : 'vertical';
        }

        return {
          id: c.id || `chan_${x}_${y}`,
          x1: x, y1: y, x2: x + w, y2: y + h,
          // `||` treats an explicit weight:0 as "not specified" and silently
          // substitutes the 0.5 default — a real, meaningful configuration
          // (reference this channel for bundling/observability, but exert
          // zero pull) was indistinguishable from omitting weight entirely.
          // ?? only falls through on null/undefined.
          weight: Number(c.weight ?? c.w ?? 0.5),
          mode,  // 'prefer', 'avoid', or 'force'
          direction,  // 'horizontal' or 'vertical'
          line_spacing: Number(c.line_spacing ?? 8),  // Gap between bundled lines
          // A config channel's own authored-band centerline — a discovered
          // trunk always gets this at registration (_registerLineSegments),
          // but a config channel never went through that path, so without
          // this it was permanently absent on the live object despite
          // trunks()'s debug introspection computing the identical value as
          // a DISPLAY-ONLY fallback (see trunks() below), silently
          // disagreeing with what the router actually used. Its real
          // consumer is _channelCrossingPoints's throughCoord: without a
          // finite crossCenter, that function falls back to averaging the
          // line's approach/depart reference points, which is only sound
          // when both are genuinely near the channel — for a channel that's
          // the LAST (or only) hop in a chain, the depart reference is the
          // line's true final destination, which can be arbitrarily far
          // away and unrelated. Confirmed as the exact root cause of a
          // reported bug: a line chained through a single channel notched
          // sharply toward that bogus averaged coordinate right at the
          // channel's entry/exit edges, because the wrong coordinate gets
          // registered as a mandatory point neither post-hoc cleanup pass
          // (_collapseSoftLegReversals/_compactPolyline) is allowed to
          // remove. Setting it here routes every config channel through the
          // clean, deterministic `crossCenter + offset` branch instead.
          crossCenter: direction === 'horizontal' ? y + h / 2 : x + w / 2,
          // Whether a line that does NOT list this channel in its own
          // route_channels may still spontaneously bundle into it via
          // _discoverTrunkCandidates. Default true preserves the existing
          // zero-config "any nearby line can join" bundling behavior; only
          // an explicit `discoverable: false` scopes this channel to just
          // the lines that reference it via route_channels — `!== false`
          // (not `?? true`) so omitted/undefined still defaults to true.
          discoverable: c.discoverable !== false
        };
      });
  }

  /**
   * Calculate channel influence on route cost — thin wrapper over
   * _corridorDelta for the existing "channel referenced by id" call
   * pattern (_computeGrid/_refineSmart's own post-hoc reporting). Kept
   * separate from _corridorDelta so those callers don't need to know
   * about corridors that aren't config-sourced channels (discovered
   * trunks, see _computeCorridorRouted) — they only ever report on what a
   * line's own req.channels explicitly named.
   * @param {Array} pts - Route points
   * @param {object} req - Route request
   * @returns {object} Channel delta with coverage stats and waypoint tracking
   * @private
   */
  _channelDelta(pts, req) {
    if (!this._channels.length || !req.channels || !req.channels.length) {
      return { delta: 0, inside: 0, outside: 0, coverage: 0, forcedOutside: false };
    }
    // Filter to requested channel IDs (ignore unknown)
    const chanSet = new Set(req.channels);
    const chans = this._channels.filter(c => chanSet.has(c.id));
    return this._corridorDelta(pts, chans, req.id);
  }

  /**
   * Calculate corridor influence on route cost — supports bundling
   * (prefer), avoiding, force, and (via mode:'prefer') discovered trunks,
   * for an EXPLICIT corridor list rather than one derived from
   * this._channels ∩ req.channels. This is what makes a discovered trunk
   * (never present in this._channels, so invisible to _channelDelta)
   * visible to the cost-comparison decision in computePath.
   * @param {Array} pts - Route points
   * @param {Array} chans - Normalized channel/trunk objects to measure against
   * @param {string|null} [routeId] - for debug logging only
   * @returns {object} Channel delta with coverage stats
   * @private
   */
  _corridorDelta(pts, chans, routeId = null) {
    if (!chans.length) return { delta: 0, inside: 0, outside: 0, coverage: 0, forcedOutside: false };

    let inside = 0;
    let outside = 0;

    // Measure coverage for each segment
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i-1], b = pts[i];
      const segLen = Math.abs(a[0]-b[0]) + Math.abs(a[1]-b[1]);
      if (segLen === 0) continue;

      // Midpoint (orthogonal segments, so use center)
      const mx = (a[0] + b[0]) / 2;
      const my = (a[1] + b[1]) / 2;

      // Check if segment is inside any requested channel
      const inChan = chans.some(c => mx >= c.x1 && mx <= c.x2 && my >= c.y1 && my <= c.y2);
      if (inChan) inside += segLen;
      else outside += segLen;
    }

    const coverage = inside / (inside + outside || 1);
    let delta = 0;
    let forcedOutside = false;

    // Apply channel influence based on each channel's mode
    for (const chan of chans) {
      const chanInside = pts.slice(1).reduce((sum, pt, i) => {
        const prev = pts[i];
        const segLen = Math.abs(pt[0] - prev[0]) + Math.abs(pt[1] - prev[1]);
        const mx = (prev[0] + pt[0]) / 2;
        const my = (prev[1] + pt[1]) / 2;
        return sum + (mx >= chan.x1 && mx <= chan.x2 && my >= chan.y1 && my <= chan.y2 ? segLen : 0);
      }, 0);

      if (chan.mode === 'prefer') {
        // Reward routing through channel (subtract cost). Capped for any
        // AUTO-JOINED corridor (see _trunkBundleDiscountCap's own comment,
        // and _mergeCorridors' own _autoJoined comment for why this is
        // keyed on "did the asking line itself request this," not on
        // whether the row's origin is 'channel' vs 'discovered' — a
        // discoverable:true config channel this line never listed in its
        // own route_channels is just as automatic a join as a genuinely
        // discovered trunk). A line's own explicitly-listed route_channels
        // never carry this flag (see _mergeCorridors — `ordered` is never
        // tagged), so a deliberate, user-authored chain's own length is
        // still never second-guessed here.
        const credited = chan._autoJoined ? Math.min(chanInside, this._trunkBundleDiscountCap) : chanInside;
        delta -= credited * chan.weight;
      } else if (chan.mode === 'avoid') {
        // Penalize routing through channel
        delta += chanInside * chan.weight * this._channelAvoidMultiplier;
      } else if (chan.mode === 'force') {
        // High penalty if channel is missed
        if (chanInside === 0) {
          delta += this._channelForcePenalty;
          forcedOutside = true;
          lcardsLog.debug(`[RouterCore] Route '${routeId}' missed forced channel '${chan.id}'`);
        } else {
          // Reward for passing through
          delta -= chanInside * chan.weight;
        }
      }
    }


    return {
      delta,
      inside,
      outside,
      coverage,
      forcedOutside
    };
  }

  _refineSmart(req, gridBase) {
    if (!gridBase || !Array.isArray(gridBase.pts) || gridBase.pts.length < 2) return gridBase;
    const bendW = (this.config?.cost_defaults?.bend ?? 10);
    const proxW = (this.config?.cost_defaults?.proximity ?? 4);
    const { penalty: penaltyBefore } = this._segmentProximityPenalty(gridBase.pts, req.clearance, req.proximity, proxW);
    // Corner-shortfall scoring: sum of max(0, targetRadius - achievedRadius)
    // across every interior corner, in absolute px — matches
    // _segmentProximityPenalty's own aggregation convention (a sum, not a
    // worst-case single value) immediately above, since a single elbow
    // shift can change up to 3 corners at once (the shifted elbow plus its
    // immediate predecessor/successor) and a max-based signal could accept
    // a candidate that fixes the worst corner while quietly worsening a
    // second one. Absolute (not normalized to req.cornerRadius) to stay
    // dimensionally consistent with every other _costComposite term, which
    // are all already px-scaled; the tradeoff is a line with a small custom
    // corner_radius needs a proportionally higher cornerRoomWeight for the
    // same relative effect — documented, not auto-normalized, to avoid a
    // second knob with subtly different semantics from the first.
    // skipNeighborClearance:true — the expensive 20-iteration binary search
    // against every other line's registered segments is skippable here
    // (leg length, not neighbor proximity, is the dominant constraint this
    // targets); the consecutive-corner adjustment pass is NOT skippable —
    // see _estimateCornerRadii's own docblock for why.
    const shortfallScore = (candidatePts) => req.cornerRoomWeight > 0
      ? this._estimateCornerRadii(candidatePts, req.cornerRadius, req.id, req.width, { skipNeighborClearance: true })
          .reduce((sum, c) => sum + Math.max(0, req.cornerRadius - c.radius), 0)
      : 0;
    let bestPts = gridBase.pts.slice();
    let bestPenalty = penaltyBefore;
    // Baseline must carry its OWN shortfall term, not just the accepted
    // candidates' — seeded here exactly like bestPenalty above (mirroring
    // the same before/after pattern _segmentProximityPenalty already uses).
    // Without this, every candidate's cost is compared against a baseline
    // that silently pays zero shortfall cost even when the ORIGINAL path's
    // corner was badly squashed, making the comparison strictly harder to
    // pass in exactly the direction that defeats the feature: a real
    // improvement could still lose to the original's phantom "shortfall=0"
    // baseline. Confirmed as the one correctness bug in this feature's
    // first draft, caught by a dedicated design-review pass — not
    // hypothetical.
    const cornerShortfallBefore = shortfallScore(bestPts);
    let bestShortfall = cornerShortfallBefore;
    let bestCost = this._costComposite(bestPts, bendW, proxW, bestPenalty) + bestShortfall * req.cornerRoomWeight;
    let detoursTried = 0;
    let detoursAccepted = 0;

    // Runs whenever EITHER obstacle-proximity refinement OR corner-room
    // refinement is active for this line — the two triggers share this same
    // elbow-shift search because they're both "is a small local nudge worth
    // it" questions scored through the same cost comparison, just with
    // different signals feeding it. The cornerStyle/cornerRadius guard
    // matters: _applyCornerRounding never even runs for bevel/miter lines or
    // corner_radius:0 (see its own call site), so scoring shortfall for
    // those would burn CPU against a target that never renders.
    if ((req.proximity > 0 || (req.cornerRoomWeight > 0 && req.cornerStyle === 'round' && req.cornerRadius > 0)) && bestPts.length > 2) {
      // Try shifting each elbow (not endpoints)
      const span = req.smart.detourSpan;
      const maxExtraBends = req.smart.maxExtraBends;
      // req.smart.minImprovement (camelCase — see buildRouteRequest's smart
      // block). This read used snake_case for years, yielding undefined —
      // NaN in the acceptance comparison below — so smart refinement never
      // accepted a single detour and all four smart_* knobs were inert.
      const minImprove = req.smart.minImprovement;
      for (let i=1;i<bestPts.length-1;i++) {
        const elbow = bestPts[i];
        const prev = bestPts[i-1];
        const next = bestPts[i+1];
        const verticalIn = prev[0] === elbow[0]; // incoming dir
        const horizontalOut = elbow[1] === next[1]; // outgoing dir
        // Only elbows where both dirs present (true elbow)
        if ((verticalIn && horizontalOut) || (!verticalIn && !horizontalOut)) {
          // A single-point elbow move can only ever preserve orthogonality on
          // ONE of its two adjacent legs — prev and next are both FIXED
          // (untouched by this candidate), so moving the corner along the
          // axis matching one leg's own direction just slides it along that
          // leg (a genuine no-op: the other leg's segment stays valid, but
          // gets collapsed straight back to the original shape by
          // _compactPolyline the moment it's re-joined with an equally-
          // oriented neighbor) — while moving it along the OTHER axis
          // produces a segment that changes both x and y at once on the
          // untouched side: diagonal, structurally invalid for this
          // Manhattan-only router. Confirmed as a real, PRE-EXISTING gap,
          // independent of corner-room scoring (reproduces identically with
          // only smart_proximity set and cornerRoomWeight at 0): this loop
          // could silently accept and render a genuinely diagonal segment,
          // since neither _compactPolyline (only removes collinear points)
          // nor _costComposite (plain L1-style sum, never axis-aware) ever
          // checked for one. A first fix attempt (reject any candidate whose
          // compacted result contains a diagonal segment, rather than repair
          // it) was tried and reverted: for a genuine 90° corner, EVERY
          // candidate hits this on one side or the other, so a pure
          // reject-only guard silently made the entire elbow-shift mechanism
          // a permanent no-op (0 detours ever accepted, for either trigger)
          // instead of just filtering bad ones — confirmed via direct
          // instrumentation (detoursTried > 0, detoursAccepted stuck at 0
          // even at an artificially large weight/span).
          //
          // The real fix: only the shift axis PERPENDICULAR to the leg that
          // would otherwise need to "extend along its own direction" is
          // geometrically meaningful, and even that one needs a genuine
          // 2-point replacement (the shifted corner PLUS one corrective
          // point), not a 1-point move, to stay orthogonal on both sides —
          // a real rectangular "bump" shape, which is exactly why
          // maxExtraBends exists as a safety cap in the first place (this
          // candidate legitimately adds one bend, by design, not by defect).
          // For verticalIn/horizontalOut (└/┌-shaped): shifting along Y
          // keeps the incoming leg vertical (same x as prev) and the
          // corrective point — at (next.x, shiftedY) — keeps the corner's
          // own new row until stepping back down to next's exact y.
          // horizontalIn/verticalOut is the exact mirror on X. Shifting
          // along the OTHER axis for either shape is the degenerate no-op
          // case above and is deliberately not generated at all — it can
          // never produce anything but the original path back again.
          const candidates = [];
          if (verticalIn && horizontalOut) {
            candidates.push([[elbow[0], elbow[1] + span], [next[0], elbow[1] + span]]);
            candidates.push([[elbow[0], elbow[1] - span], [next[0], elbow[1] - span]]);
          } else {
            candidates.push([[elbow[0] + span, elbow[1]], [elbow[0] + span, next[1]]]);
            candidates.push([[elbow[0] - span, elbow[1]], [elbow[0] - span, next[1]]]);
          }
          let tries = 0;
          for (const [shifted, corrective] of candidates) {
            if (tries++ >= req.smart.maxDetoursPerElbow) break;
            detoursTried++;
            const newPts = bestPts.slice(0, i).concat([shifted, corrective], bestPts.slice(i + 1));
            // Prevent duplicate successive collinear points (basic) — also
            // what collapses `corrective` away for free when it happens to
            // coincide with `next` (span exactly matching an existing
            // offset), leaving a clean 1-bend result instead of a redundant
            // zero-length segment.
            const compact = this._compactPolyline(newPts);
            if (compact.length - bestPts.length > maxExtraBends) continue;
            // Three safety checks the geometry above doesn't (and can't)
            // rule out on its own: the shifted+corrective bump is
            // deliberately axis-aligned by construction (no diagonal
            // possible), but nothing stops it from landing partway through
            // a registered obstacle, backtracking against the route's own
            // established flow direction at a point _compactPolyline
            // doesn't collapse (a genuine reversal, not a tidy pass-
            // through), or landing outside the card's own declared
            // viewBox entirely. All three are real, confirmed regressions
            // found live once candidates actually started getting accepted
            // (see this loop's own history above): an accepted candidate
            // rendered a line straight through a control it had correctly
            // avoided before refinement ran, and (separately) a candidate
            // with zero obstacles/reversal issues still shifted an elbow
            // clean off the bottom of the viewBox — nothing else in this
            // loop's cost comparison has any notion of "off-canvas" being
            // worse than "on-canvas", so a large enough corner-radius
            // shortfall elsewhere in the same path could make an
            // off-viewBox candidate look like a genuine improvement.
            // Reject outright rather than attempt a repair — unlike the
            // orthogonality case, there's no single well-defined "fix" for
            // any of the three (which direction to swing wider around the
            // obstacle, how to un-reverse without picking a different span
            // entirely, or how far back onto the canvas to pull a shifted
            // point), and skipping a bad candidate is always safe: the
            // baseline (pre-refinement) path is never itself in question.
            const vb = this.viewBox || [0, 0, 400, 200];
            let invalid = false;
            for (let k = 1; k < compact.length; k++) {
              const a = compact[k-1], b = compact[k];
              if (this._segmentCrossesObstacle(a, b)) { invalid = true; break; }
              if (b[0] < vb[0] || b[0] > vb[0] + vb[2] || b[1] < vb[1] || b[1] > vb[1] + vb[3]) { invalid = true; break; }
              if (k < compact.length - 1) {
                const c = compact[k+1];
                const d1 = a[0] === b[0] ? b[1]-a[1] : b[0]-a[0];
                const d2 = b[0] === c[0] ? c[1]-b[1] : c[0]-b[0];
                const sameAxis = (a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1]);
                if (sameAxis && d1 !== 0 && d2 !== 0 && Math.sign(d1) !== Math.sign(d2)) { invalid = true; break; }
              }
            }
            if (invalid) continue;
            const { penalty: p2 } = this._segmentProximityPenalty(compact, req.clearance, req.proximity, proxW);
            const shortfall2 = shortfallScore(compact);
            const cost2 = this._costComposite(compact, bendW, proxW, p2) + shortfall2 * req.cornerRoomWeight;
            if (cost2 + minImprove <= bestCost) {
              bestCost = cost2;
              bestPts = compact;
              bestPenalty = p2;
              bestShortfall = shortfall2;
              detoursAccepted++;
            }
          }
        }
      }
    }

    // Reporting only — see _computeGrid's identical comment. Prefer/avoid
    // geometry is already decided by the A* search's per-cell cost bias
    // (this smart pass's gridBase came from a _computeGrid call that already
    // applied it); force channels never reach this method (computePath
    // routes them through _computeForceRouted instead).
    const channelInfo = this._channelDelta(bestPts, req);
    bestCost = this._costComposite(bestPts, bendW, proxW, bestPenalty, channelInfo.delta) + bestShortfall * req.cornerRoomWeight;
    const d = this._polylineToPath(bestPts);
    const baseMeta = gridBase.meta || {};
    baseMeta.strategy = 'smart';
    baseMeta.cost = bestCost;
    baseMeta.bends = Math.max(0, bestPts.length - 2);
    baseMeta.segments = bestPts.length - 1;
    baseMeta.smart = {
      penaltyBefore,
      penaltyAfter: bestPenalty,
      cornerShortfallBefore,
      cornerShortfallAfter: bestShortfall,
      detoursTried,
      detoursAccepted
    };
    if (req.channels?.length) {
      baseMeta.channel = {
        mode: channelInfo.mode,
        insidePx: channelInfo.inside,
        outsidePx: channelInfo.outside,
        coveragePct: Number((channelInfo.coverage*100).toFixed(1)),
        deltaCost: channelInfo.delta,
        forcedOutside: channelInfo.forcedOutside
      };
    }
    return { d, pts: bestPts, meta: baseMeta };
  }

  /**
   * String key for a point, used to test set membership by coordinate
   * rather than by object identity or array index.
   * @param {number[]} p
   * @private
   */
  _ptKey(p) {
    return p[0] + ',' + p[1];
  }

  /**
   * Structural backstop for _computeCorridorRouted: a chained route is
   * assembled from independently-pathfound legs, spliced together at
   * whatever point each leg's own construction chose as its boundary (see
   * _pushBundledApproachLegs / the k===0 and last-leg hint downgrades).
   * This session found and fixed several distinct mechanisms that could
   * make two adjacent legs meet at a splice point in a way that reverses
   * direction on the same axis — each one a different root cause, in a
   * different function, discovered only via real MSD configs (most
   * recently via a higher-line-count stress scenario, after the earlier,
   * hint-source-string-based version of this same backstop shipped:
   * that version wrongly treated a 'channel_axis'-hinted interior 'mid'
   * point from _pushBundledApproachLegs as sacred, even though that hint
   * only steers the leg's own search direction — the point itself is
   * explicitly documented as not a real edge-crossing, and missed exactly
   * that reversal shape). Rather than assume no further mechanism exists,
   * this collapses any reversal found at a point that isn't one of this
   * chain's real crossings — `mandatoryPoints`, built in
   * _computeCorridorRouted directly from each channel's own entry/exit
   * and the whole chain's own two ends, by coordinate, independent of
   * which hint string a leg touching that point happens to carry — mirroring
   * computePath's own outer stub-splice collapse (including its
   * obstacle-crossing guard: dropping the splice point must never trade a
   * visible reversal for cutting through an obstacle the detour via that
   * point was the only reason avoided).
   * @param {number[][]} pts
   * @param {Set<string>} mandatoryPoints
   * @returns {number[][]}
   * @private
   */
  _collapseSoftLegReversals(pts, mandatoryPoints) {
    if (pts.length <= 2) return pts;
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = out[out.length - 1];
      const b = pts[i];
      const c = pts[i + 1];
      if (!mandatoryPoints.has(this._ptKey(b))) {
        const sameX = a[0] === b[0] && b[0] === c[0];
        const sameY = a[1] === b[1] && b[1] === c[1];
        if (sameX || sameY) {
          const d1 = sameX ? (b[1] - a[1]) : (b[0] - a[0]);
          const d2 = sameX ? (c[1] - b[1]) : (c[0] - b[0]);
          if (d1 !== 0 && d2 !== 0 && Math.sign(d1) !== Math.sign(d2) && !this._segmentCrossesObstacle(a, c)) {
            continue; // drop b: a soft splice point that reversed direction
          }
        }
      }
      out.push(b);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  _compactPolyline(pts) {
    if (pts.length <= 2) return pts;
    const out = [pts[0]];
    for (let i=1;i<pts.length-1;i++) {
      const a = out[out.length-1];
      const b = pts[i];
      const c = pts[i+1];
      const sameX = a[0] === b[0] && b[0] === c[0];
      const sameY = a[1] === b[1] && b[1] === c[1];
      if (sameX || sameY) {
        // Collinear on this axis — but only drop b if a->b->c is genuinely
        // redundant (monotonic or stationary). If the two legs run in
        // OPPOSITE directions along that axis, b marks a real reversal —
        // dropping it wouldn't just tidy the polyline, it would silently
        // erase the fact that a reversal happened at all. Confirmed via a
        // force-channel chain whose mandatory crossing point got compacted
        // away this way, making the rendered path skip the channel entirely
        // while still reporting it as "visited" internally.
        const d1 = sameX ? (b[1] - a[1]) : (b[0] - a[0]);
        const d2 = sameX ? (c[1] - b[1]) : (c[0] - b[0]);
        if (d1 === 0 || d2 === 0 || Math.sign(d1) === Math.sign(d2)) continue;
      }
      out.push(b);
    }
    out.push(pts[pts.length-1]);
    return out;
  }

  /**
   * Shortest distance from point `p` to any OTHER line's registered
   * axis-aligned segment (`this._crossings`), used to keep corner-rounding
   * from bulging into another line's rendered path — see
   * _applyCornerRounding's own comment for why this is needed (rounding is
   * otherwise entirely blind to other lines' geometry). Distance to an
   * axis-aligned segment is the perpendicular distance when `p` projects
   * onto the segment's span, else the distance to the nearer endpoint —
   * the standard point-to-segment formula, specialized for
   * horizontal/vertical segments only (every registered segment is one or
   * the other).
   *
   * Nets out BOTH lines' own rendered stroke width from the raw centerline
   * distance — half of each, since a stroke extends that far outward from
   * its centerline on each side. Confirmed as a real, reported gap: stroke
   * width was previously invisible to this whole clearance system, so a
   * centerline gap that looked "clear" by a unit or two could still leave
   * two visibly thick lines' actual rendered edges overlapping — and
   * conversely, a corner already correctly clamped for the OLD (centerline-
   * only) reason would clamp even tighter once width is netted in,
   * producing the "wider stroke exposes a squared-off inner edge" artifact
   * a live report described (a radius below roughly half the stroke width
   * literally cannot render as a curve on the inner edge — an SVG stroking
   * fact, not a bug in the arc math itself; the fix is a tighter radius
   * bound here, not different arc geometry).
   * @param {number[]} p
   * @param {string} askingLineId - never measure against a line's own segments
   * @param {number} [askingWidth] - the asking line's own rendered stroke width
   * @param {Set<string>|null} [excludeLineIds] - additional line ids to skip
   *   entirely, beyond askingLineId's own — used by _estimateCornerRadii to
   *   omit a matched bundle-mate sibling's registered (straight-segment)
   *   entries once that specific relationship is being checked via the
   *   exact `_siblingArcClearance` arc-vs-arc comparison instead. Without
   *   this, `Math.min`-ing the old proxy signal alongside the new exact one
   *   could only ever make a corner's resolved radius SMALLER than the old
   *   proxy already produced on its own (the proxy's own straight-segment
   *   comparison against that same sibling remains, at best, as tight as
   *   before) — never larger, defeating the entire point of the more
   *   accurate replacement. Confirmed live: the reported scenario's binding
   *   constraint on line_5's exit radius was exactly line_6's own
   *   registered depart-leg segment, the identical relationship
   *   `_siblingArcClearance` models directly — excluding it here is what
   *   lets the exact check actually take over for that pair.
   * @returns {number} Infinity if no other segments are registered
   * @private
   */
  /**
   * Exact (not proxy) clearance between a candidate corner's own swept arc
   * and a bundle-mate's ALREADY-RESOLVED corner arc, for the case where
   * both corners share the identical turn shape (same vIn/vOut cardinal
   * pair — see _matchedSiblingArcs). Unlike _distanceToNearestOtherLineSegment's
   * candidate-CENTER-to-registered-segment proxy (a sufficient-but-not-
   * necessary safety bound — see this file's own corner-clearance history),
   * both arcs' full swept shapes are fully known here (not just a center
   * point), so sampling each independently at K+1 angles and taking the
   * minimum pairwise distance converges to the TRUE rendered gap as K
   * grows. Verified against tests/routing's flattenSvgPath oracle
   * (bundledScenario's line_5/line_6): K=12 tracks true clearance within
   * ~0.5%, decisively tighter than both reverted attempts documented in
   * tmp/ROUTING_ARC_CLEARANCE_FOLLOWUP.md (which used a candidate-center
   * or matched-single-index proxy instead of this full pairwise search,
   * and were measurably too conservative or, worse, wrong in the opposite
   * direction). NOT matched single-index (candidate sample i vs sibling
   * sample i) — confirmed via the same harness that matched-index
   * sampling is a needlessly loose bound (predicted ~13.2 vs true ~9.55 in
   * the reference scenario) because the true closest-approach pair
   * between two differently-centered arcs generally sits at DIFFERENT
   * sweep fractions on each arc, not the same one.
   * @param {number[]} p - this corner's own sharp point
   * @param {number[]} vInUnit
   * @param {number[]} vOutUnit
   * @param {number} r - candidate radius being tested
   * @param {{p:number[], vInUnit:number[], vOutUnit:number[], radius:number, width:number}} sibling
   * @param {number} ownWidth
   * @returns {number}
   * @private
   */
  _siblingArcClearance(p, vInUnit, vOutUnit, r, sibling, ownWidth) {
    const K = 12;
    const selfPts = [];
    for (let s = 0; s <= K; s++) {
      const theta = (Math.PI / 2) * (s / K);
      const cos = Math.cos(theta), sin = Math.sin(theta);
      selfPts.push([
        p[0] + r * (vOutUnit[0] - vInUnit[0]) - r * cos * vOutUnit[0] + r * sin * vInUnit[0],
        p[1] + r * (vOutUnit[1] - vInUnit[1]) - r * cos * vOutUnit[1] + r * sin * vInUnit[1]
      ]);
    }
    const sr = sibling.radius;
    let best = Infinity;
    const margin = (ownWidth + (sibling.width || 0)) / 2;
    for (let t = 0; t <= K; t++) {
      const theta = (Math.PI / 2) * (t / K);
      const cos = Math.cos(theta), sin = Math.sin(theta);
      const bx = sibling.p[0] + sr * (sibling.vOutUnit[0] - sibling.vInUnit[0]) - sr * cos * sibling.vOutUnit[0] + sr * sin * sibling.vInUnit[0];
      const by = sibling.p[1] + sr * (sibling.vOutUnit[1] - sibling.vInUnit[1]) - sr * cos * sibling.vOutUnit[1] + sr * sin * sibling.vInUnit[1];
      for (const a of selfPts) {
        const d = Math.hypot(a[0] - bx, a[1] - by) - margin;
        if (d < best) best = d;
      }
    }
    return best;
  }

  /**
   * Exact clearance of a candidate corner's arc (radius `r` at `p`) from every
   * OTHER line: their straight segments (trimmed, as drawn) and their resolved
   * corner arcs (_cornerArcs), sampled like _siblingArcClearance. Used only to
   * widen a corner the centre-distance proxy would clamp (2026-11-19, the routing
   * lab's corner turn: a 34 turn cleared the inner line's arc, the proxy allowed 21
   * because that line's row lay inside the corner's circle, not near its arc).
   * @param {number[]} p
   * @param {number[]} vInUnit
   * @param {number[]} vOutUnit
   * @param {number} r
   * @param {string} routeId
   * @param {number} ownWidth
   * @returns {number}
   * @private
   */
  _arcClearanceToOthers(p, vInUnit, vOutUnit, r, routeId, ownWidth) {
    const K = 12;
    const selfPts = [];
    for (let s = 0; s <= K; s++) {
      const theta = (Math.PI / 2) * (s / K);
      const cos = Math.cos(theta), sin = Math.sin(theta);
      selfPts.push([
        p[0] + r * (vOutUnit[0] - vInUnit[0]) - r * cos * vOutUnit[0] + r * sin * vInUnit[0],
        p[1] + r * (vOutUnit[1] - vInUnit[1]) - r * cos * vOutUnit[1] + r * sin * vInUnit[1]
      ]);
    }
    let best = Infinity;
    for (const seg of this._crossings) {
      if (seg.lineId === routeId) continue;
      const margin = (ownWidth + (seg.width || 0)) / 2;
      const horizontal = seg.direction === 'horizontal';
      const lo = horizontal ? Math.min(seg.x1 + (seg.trimLo || 0), seg.x2) : Math.min(seg.y1 + (seg.trimLo || 0), seg.y2);
      const hi = horizontal ? Math.max(seg.x2 - (seg.trimHi || 0), lo) : Math.max(seg.y2 - (seg.trimHi || 0), lo);
      for (const a of selfPts) {
        const along = horizontal ? a[0] : a[1];
        const d1 = along < lo ? lo - along : along > hi ? along - hi : 0;
        const d2 = horizontal ? Math.abs(a[1] - seg.y1) : Math.abs(a[0] - seg.x1);
        const d = Math.hypot(d1, d2) - margin;
        if (d < best) best = d;
      }
    }
    for (const [lineId, arcs] of this._cornerArcs) {
      if (lineId === routeId) continue;
      for (const arc of arcs) {
        const d = this._siblingArcClearance(p, vInUnit, vOutUnit, r, arc, ownWidth);
        if (d < best) best = d;
      }
    }
    return best;
  }

  /**
   * Finds the trunk/channel row (if any) whose already-registered member
   * entry for `routeId` has a flow span exactly matching the segment
   * ending at `p` (pPrev -> p) — i.e. `p` is this line's own trunk-exit
   * corner for that row. Reads ONLY already-registered state from a prior
   * pass/call (this line's own previous registration, or the very first
   * pass ever, before anything has registered at all); returns null in
   * either the "not a trunk-exit corner" or "nothing registered yet" case,
   * and the caller's matched-sibling clearance naturally no-ops — the
   * same "pass 1 unchanged" property _registerCrossingSegment's own
   * trimLo/trimHi already established.
   * @param {number[]} pPrev
   * @param {number[]} p
   * @param {string} routeId
   * @returns {{ row: object, atLo: boolean } | null}
   * @private
   */
  _matchedTrunkCorner(pPrev, p, routeId) {
    const horizontal = pPrev[1] === p[1];
    if (!horizontal && pPrev[0] !== p[0]) return null;
    const flow = horizontal ? 0 : 1;
    const flowLo = Math.min(pPrev[flow], p[flow]);
    const flowHi = Math.max(pPrev[flow], p[flow]);
    const direction = horizontal ? 'horizontal' : 'vertical';
    for (const row of this._trunks) {
      if (row.direction !== direction) continue;
      const member = row.members?.get(routeId);
      if (!member) continue;
      // `p` must sit exactly at one end of the registered span, and the run into it
      // must lie inside the span: a collinear point before it (a line's own anchor
      // stub, [105,50] [130,50] [560,50]) splits the run without changing the span,
      // and an exact match missed the outer line of a fanning trunk exit (2026-11-19,
      // the Live Demo routing view: A's turn down clamped to 13 against B's drop)
      if (p[flow] === member[1] && member[0] <= flowLo && p[flow] === flowHi) return { row, atLo: false };
      if (p[flow] === member[0] && member[1] >= flowHi && p[flow] === flowLo) return { row, atLo: true };
    }
    return null;
  }

  /**
   * Every OTHER member of `row` that has already registered a corner, at
   * the SAME relative end of the row's flow span (`atLo`), with the
   * IDENTICAL turn shape as the asking corner — a genuine bundle-mate
   * "doing the same turn." Matches the full (vInUnit, vOutUnit) pair, not
   * just their difference (offsetDir): two geometrically DISTINCT turn
   * shapes (e.g. arriving leftward/departing downward vs. arriving
   * upward/departing rightward) can share the same offsetDir vector while
   * sweeping in OPPOSITE rotational senses (the vIn×vOut cross product
   * sign differs) — offsetDir alone would falsely match them as "the same
   * turn" when they're mirror images.
   * @param {object} row - a live `_trunks` row
   * @param {boolean} atLo
   * @param {number[]} vInUnit
   * @param {number[]} vOutUnit
   * @param {string} askingLineId
   * @param {number[]|null} [p] - the asking corner: a sibling turning onto the SAME line out
   *   (its exit drawn on top of this one's) is left out; their arcs have no clearance to
   *   measure, and loosening each against the other cycled between passes (2026-11-19)
   * @returns {{lineId:string, p:number[], vInUnit:number[], vOutUnit:number[], radius:number, width:number}[]}
   * @private
   */
  _matchedSiblingArcs(row, atLo, vInUnit, vOutUnit, askingLineId, p = null) {
    const out = [];
    if (!row.members) return out;
    for (const [memberId, tuple] of row.members) {
      if (memberId === askingLineId) continue;
      const cornerInfo = tuple[3];
      const end = atLo ? cornerInfo?.lo : cornerInfo?.hi;
      if (!end) continue;
      if (end.vInUnit[0] !== vInUnit[0] || end.vInUnit[1] !== vInUnit[1]) continue;
      if (end.vOutUnit[0] !== vOutUnit[0] || end.vOutUnit[1] !== vOutUnit[1]) continue;
      if (p && end.p && (vOutUnit[0] === 0 ? end.p[0] === p[0] : end.p[1] === p[1])) continue;
      out.push({ ...end, lineId: memberId });
    }
    return out;
  }

  /**
   * @param {number[]} p
   * @param {string|null} askingLineId
   * @param {number} [askingWidth]
   * @param {Set<string>|null} [excludeLineIds]
   */
  _distanceToNearestOtherLineSegment(p, askingLineId, askingWidth = 0, excludeLineIds = null, untrimmed = false) {
    let best = Infinity;
    for (const seg of this._crossings) {
      if (seg.lineId === askingLineId) continue;
      if (excludeLineIds && excludeLineIds.has(seg.lineId)) continue;
      // Shrink the segment's effective span by its OWN registered corner
      // trims (see _registerLineSegments' own radiusAt map) before the
      // usual point-to-segment math — otherwise a corner is clamped
      // against space that segment's OWNER has already rounded away from,
      // even though the real rendered path isn't there anymore. Defaults
      // to 0 (today's exact behavior) when absent. Guarded by Math.min so
      // an over-trimmed span can't invert (already structurally prevented
      // by _estimateCornerRadii's own adjacent-corner cap, which is where
      // these trim values come from — this is defense in depth, not the
      // primary safeguard).
      let dx, dy;
      if (seg.direction === 'horizontal') {
        const effX1 = untrimmed ? seg.x1 : Math.min(seg.x1 + (seg.trimLo || 0), seg.x2);
        const effX2 = untrimmed ? seg.x2 : Math.max(seg.x2 - (seg.trimHi || 0), effX1);
        dx = p[0] < effX1 ? effX1 - p[0] : p[0] > effX2 ? p[0] - effX2 : 0;
        dy = Math.abs(p[1] - seg.y1);
      } else {
        const effY1 = untrimmed ? seg.y1 : Math.min(seg.y1 + (seg.trimLo || 0), seg.y2);
        const effY2 = untrimmed ? seg.y2 : Math.max(seg.y2 - (seg.trimHi || 0), effY1);
        dy = p[1] < effY1 ? effY1 - p[1] : p[1] > effY2 ? p[1] - effY2 : 0;
        dx = Math.abs(p[0] - seg.x1);
      }
      const d = Math.hypot(dx, dy) - (askingWidth + (seg.width || 0)) / 2;
      if (d < best) best = d;
    }
    return best;
  }

  /**
   * Computes each interior corner's achievable rounding radius for a
   * polyline, WITHOUT rendering anything — the shared decision logic behind
   * `_applyCornerRounding`'s own arc rendering, extracted so a route-
   * refinement pass (see `_refineSmart`'s corner-room scoring) can ask "how
   * would this corner round?" without paying for or duplicating the render
   * step itself. Purely mechanical extraction of what was previously
   * `_applyCornerRounding`'s own "pre-calculate radii" + "adjust consecutive
   * corners" blocks — same operations, same order, same floating-point
   * evaluation; `_applyCornerRounding` now just calls this and continues
   * into its render loop with the returned array exactly as before.
   *
   * `skipNeighborClearance` skips the expensive part only — the 20-
   * iteration binary search against every other line's registered segments
   * (`_distanceToNearestOtherLineSegment`) — while ALWAYS still running the
   * consecutive-corner adjustment pass. That pass is not optional to skip:
   * it's exactly what fires for two corners sharing a short segment (the
   * dominant shape of a tight detour), so omitting it would make a cheap
   * refinement-time estimate systematically UNDER-report the shortfall in
   * precisely the cases corner-room refinement exists to fix.
   * @param {number[][]} pts
   * @param {number} radiusGlobal - target corner radius (viewBox units)
   * @param {string|null} routeId - this line's own id (excluded from neighbor
   *   clearance checks); when falsy, neighbor clearance is skipped
   *   regardless of `skipNeighborClearance` (mirrors the original inline
   *   `routeId` truthiness check)
   * @param {number} [ownWidth] - this line's rendered stroke width
   * @param {{ skipNeighborClearance?: boolean, perCornerRadius?: (number|null)[]|null }} [opts]
   *   `perCornerRadius[i-1]`, when non-null, replaces `radiusGlobal` as the
   *   TARGET for the corner at `pts[i]` — everything below (room clamp,
   *   neighbor-clearance shrink, consecutive-corner scaling) still applies
   *   on top of it as a ceiling, exactly as it does for `radiusGlobal`.
   * @returns {CornerRadius[]}
   * @private
   */
  _estimateCornerRadii(pts, radiusGlobal, routeId = null, ownWidth = 0, { skipNeighborClearance = false, perCornerRadius = null } = {}) {
    const arcMin = 1;
    /** @type {CornerRadius[]} */
    const cornerRadii = [];
    for (let i = 1; i < pts.length - 1; i++) {
      const pPrev = pts[i - 1];
      const p = pts[i];
      const pNext = pts[i + 1];
      const vIn = [p[0] - pPrev[0], p[1] - pPrev[1]];
      const vOut = [pNext[0] - p[0], pNext[1] - p[1]];
      const lenIn = Math.sqrt(vIn[0] * vIn[0] + vIn[1] * vIn[1]);
      const lenOut = Math.sqrt(vOut[0] * vOut[0] + vOut[1] * vOut[1]);
      // A point where vIn/vOut point in the exact same direction (cross=0,
      // dot>0) isn't a real corner — it's a straight pass-through (e.g. a
      // collinear waypoint left over from stitching legs together) that
      // the render loop below already skips (its tangentDist naturally
      // goes to 0). Without this check it still gets a nonzero pre-calc
      // radius here purely from lenIn/lenOut, which then falsely competes
      // with a genuinely adjacent real corner for the same shared segment
      // in the "adjust consecutive corners" step right below — shrinking
      // that real corner's radius for no reason, since the degenerate
      // point never actually consumes any of that segment itself.
      // Confirmed as a real bug: a channel-bundling nudge point immediately
      // after a collinear stub segment shrank the next real corner from 4
      // to 2.6px, compounding an already-too-short segment.
      const cross = vIn[0] * vOut[1] - vIn[1] * vOut[0];
      const dot = vIn[0] * vOut[0] + vIn[1] * vOut[1];
      const isStraightThrough = cross === 0 && dot > 0;
      const target = (perCornerRadius && perCornerRadius[i - 1] != null) ? /** @type {number} */ (perCornerRadius[i - 1]) : radiusGlobal;
      let r = isStraightThrough ? 0 : Math.min(target, lenIn / 2, lenOut / 2);
      // Clamp against bulging into another line's own registered path.
      // Corner rounding is otherwise entirely blind to other lines'
      // geometry — the underlying straight polyline can have a real (if
      // small) gap to another line, yet still round into it, because
      // rounding never re-checks anything once the route's own shape is
      // decided. Confirmed as a real bug via a live user report and a
      // flattened-arc intersection check: two lines' straight polylines
      // only grazed a shared corner point (zero real crossing), yet their
      // independently-rounded corners — each shrunk small by short
      // adjacent segments, so both already tightly packed near that same
      // point — bulged into each other, producing a crossing that didn't
      // exist in the underlying route at all.
      //
      // For an ORTHOGONAL corner (the overwhelming majority in this
      // router), the fillet's center sits at a FIXED direction from the
      // sharp corner point, independent of radius: `center = p +
      // radius*(vOutUnit - vInUnit)` (magnitude sqrt(2), since perpendicular
      // unit vectors) — the standard construction (tangent points sit
      // exactly `radius` from the corner along each leg; the center is
      // equidistant `radius` from both, offset perpendicular to each line).
      // Every point on the actual SWEPT arc (the 90° quarter nearest the
      // corner) is then within `radius` of that center. This lets the
      // clearance check target the arc's OWN true position — a circle of
      // `radius` centered at `center` — instead of conservatively assuming
      // the whole arc could be anywhere within `radius` of the sharp
      // corner point itself (the first version of this fix): that
      // assumption is safe but often needlessly tight, since a corner can
      // curve AWAY from a nearby line just as easily as toward it, and
      // still forced a tiny radius even when the arc's own real sweep
      // never came remotely close. Confirmed as a real case: a corner
      // curving away from a line only 8 units away (by raw point distance)
      // was clamped to ~7 despite the true arc never leaving a region ~1
      // unit from where it started, when it had genuine room for a much
      // larger, requested radius.
      //
      // Binary search (not a closed form) because the target function —
      // distance from a moving center to the nearest OTHER line's nearest
      // segment, minus the trial radius — has a kink wherever the nearest
      // segment changes or the center's projection crosses a segment
      // endpoint; 20 iterations is comfortably enough precision for a
      // visual radius and cheap enough to run per corner. r=0 (a sharp,
      // un-rounded corner) is always trivially safe as the search floor —
      // zero radius means zero arc extent, regardless of raw clearance.
      // `skipNeighborClearance` bypasses this whole (expensive) block for a
      // fast refinement-time estimate — see this function's own docblock.
      if (!skipNeighborClearance && !isStraightThrough && routeId) {
        const isOrthCorner = (vIn[0] === 0 || vIn[1] === 0) && (vOut[0] === 0 || vOut[1] === 0) &&
          !(vIn[0] === 0 && vIn[1] === 0) && !(vOut[0] === 0 && vOut[1] === 0) &&
          !(Math.sign(vIn[0]) === Math.sign(vOut[0]) && vIn[0] !== 0) &&
          !(Math.sign(vIn[1]) === Math.sign(vOut[1]) && vIn[1] !== 0);
        if (isOrthCorner && lenIn > 0 && lenOut > 0) {
          const vInUnit = [vIn[0] / lenIn, vIn[1] / lenIn];
          const vOutUnit = [vOut[0] / lenOut, vOut[1] / lenOut];
          const offsetDir = [vOutUnit[0] - vInUnit[0], vOutUnit[1] - vInUnit[1]];
          // Matched bundle-mate siblings (same trunk, same turn shape,
          // same relative end of the trunk's flow span) get an EXACT
          // arc-vs-arc clearance signal (_siblingArcClearance), used to
          // LOOSEN this corner's radius beyond the generic proxy below,
          // never to replace it outright. Empty whenever this corner isn't
          // a bundle-mate trunk-exit, or no sibling has resolved a
          // matching corner yet (always true on this line's own very
          // first pass) — the mechanism naturally no-ops in both cases.
          const match = this._matchedTrunkCorner(pPrev, p, routeId);
          const siblings = match ? this._matchedSiblingArcs(match.row, match.atLo, vInUnit, vOutUnit, routeId, p) : [];
          const siblingIds = siblings.length ? new Set(siblings.map(s => s.lineId)) : null;
          let lo = 0, hi = r;
          for (let iter = 0; iter < 20; iter++) {
            const mid = (lo + hi) / 2;
            const center = [p[0] + mid * offsetDir[0], p[1] + mid * offsetDir[1]];
            // Baseline: the plain, already-shipped proxy against EVERY
            // other line (including any matched sibling's own registered
            // straight segments), exactly as before this feature —
            // already proven to only loosen pass over pass
            // (trimLo/trimHi's own convergence argument). This is a
            // floor: the exact-arc mechanism below is only ever allowed to
            // Math.max on TOP of it, never replace it outright. Excluding
            // a matched sibling from the proxy and substituting the exact
            // check in its place was tried and confirmed (via the
            // reported live scenario's own harness fixture) to genuinely
            // OSCILLATE — two mutually-matched siblings (line_5/line_6)
            // each read the OTHER's previous-pass resolved radius with no
            // monotonic anchor, cycling between ~2.7 and ~34 indefinitely
            // instead of converging. Flooring against the untouched proxy
            // keeps the existing monotonic guarantee intact while still
            // letting the exact check improve on it whenever it finds
            // more real room than the proxy's straight-segment model saw.
            let clearance = this._distanceToNearestOtherLineSegment(center, routeId, ownWidth) - mid;
            if (siblingIds) {
              let combined = this._distanceToNearestOtherLineSegment(center, routeId, ownWidth, siblingIds) - mid;
              for (const sib of siblings) {
                const sibClearance = this._siblingArcClearance(p, vInUnit, vOutUnit, mid, sib, ownWidth);
                if (sibClearance < combined) combined = sibClearance;
              }
              if (combined > clearance) clearance = combined;
            }
            // the proxy would clamp: the arc's real clearance from every other line may
            // still allow it (only ever widens, never narrows: Math.max)
            if (clearance < arcMin) {
              const exact = this._arcClearanceToOthers(p, vInUnit, vOutUnit, mid, routeId, ownWidth);
              if (exact > clearance) clearance = exact;
            }
            if (clearance >= arcMin) lo = mid; else hi = mid;
          }
          r = lo;
        } else {
          // Non-orthogonal (rare in this Manhattan-style router — not
          // rigorously covered by the fillet-center proof above, whose
          // tangentDist formula depends on the corner's own angle) falls
          // back to the original, safe-but-conservative point-distance
          // bound instead.
          const clearance = this._distanceToNearestOtherLineSegment(p, routeId, ownWidth);
          if (clearance < r) r = Math.max(0, clearance - arcMin);
        }
      }
      cornerRadii.push({ index: i, radius: r, lenIn, lenOut });
    }

    // Adjust radii if consecutive corners have overlapping trims
    for (let i = 0; i < cornerRadii.length - 1; i++) {
      const curr = cornerRadii[i];
      const next = cornerRadii[i + 1];

      // Check if these corners share a segment (consecutive in point array)
      if (next.index === curr.index + 1) {
        const segmentLength = curr.lenOut; // Same as next.lenIn
        const totalTrim = curr.radius + next.radius;

        // Check if trim points overlap or leave insufficient space
        // Trigger when combined trims exceed 70% of segment (leaving less than 30% for the line)
        if (totalTrim >= segmentLength * 0.70) {
          // Reduce both radii proportionally to leave a gap — normally 35%
          // (use 65% of the segment), reserved so two GENUINELY separate
          // corners that just happen to be moderately close still show a
          // visibly distinct straight bit between them. For a very short
          // shared segment (a handful of px — below this same function's
          // own arcMin-based floor for a meaningful corner at all), that
          // reasoning doesn't hold: there's no perceptibly "visible gap"
          // left at 35% vs 5% either way, and insisting on one anyway
          // forces BOTH radii below arcMin, rendering a sharp double-kink
          // instead of any rounding at all. This is exactly the shape of a
          // corridor-bundling nudge's own tiny cross-axis correction leg —
          // genuinely two ends of ONE transition, not two independently
          // competing corners — so use a much more generous 95% target
          // there instead, letting a small but real, visible curve render.
          const target = segmentLength <= arcMin * 4 ? 0.95 : 0.65;
          const scale = (segmentLength * target) / totalTrim;
          curr.radius *= scale;
          next.radius *= scale;
        }
      }
    }

    return cornerRadii;
  }

  /**
   * Replaces a bundle's lane-separation S-curve corners (the nudge/mid pair
   * `_pushBundledApproachLegs` builds when several lines converge onto a
   * shared channel's own tightly-packed lanes) with a genuine "reverse
   * curve" — two tangent arcs of the FULL configured `corner_radius`,
   * sweeping only as much angle as this line's own crossDist actually
   * needs — instead of the plain per-vertex quarter-circle fillet
   * `_estimateCornerRadii` would otherwise compute for these two points,
   * which is hard-capped at roughly `crossDist * 0.325` regardless of
   * `corner_radius` (see "Cross-Axis-Aware Corridor-Entry Nudge Sizing" in
   * the architecture doc — that formula is UNCHANGED and still exactly
   * correct for every corner this function doesn't touch).
   *
   * Superseded design note: an earlier version of this mechanism instead
   * clamped every bundle member down to the group's smallest achievable
   * quarter-circle radius (`Math.min` across a small sibling registry,
   * converging over the discovery loop) — genuinely uniform, but every
   * member rendered at whatever its tightest bundle-mate could manage,
   * often far short of the configured `corner_radius`. Reconsidered after
   * seeing the real result live: with THIS construction, every member
   * independently targets the same `radiusGlobal`, so uniformity falls out
   * of matching a shared target rather than clamping to a shared floor —
   * no cross-line registry/coordination needed for the radius itself
   * anymore (only `_pushBundledApproachLegs`'s laneStagger removal, a
   * separate, still-needed fix for STARTING POSITION, not size).
   *
   * `hints` comes directly from `_pushBundledApproachLegs`, which already
   * knows exactly which two points are the nudge/mid pair and which
   * channel they belong to the moment it builds them (not built on
   * `_matchedTrunkCorner` — see that decision recorded in the prior
   * revision of this comment in git history: it identifies a TRUNK-EXIT
   * corner, keyed to a registered trunk MEMBER span, which the S-curve's
   * own internal nudge/mid segments structurally never satisfy).
   *
   * Mutates `cornerRadii` in place: for a matched pair, both entries get a
   * `.reverseCurve` descriptor (consumed by `_applyCornerRounding`'s
   * render loop instead of its normal per-vertex quarter-circle path) and
   * `.radius` set to the achieved `R` (kept in sync for any other code
   * reading `.radius`, e.g. crossing-clearance trim registration — an
   * approximation for a partial-sweep shape, but a reasonable one: `R`
   * still bounds how far the curve reaches into the segment). Silently
   * no-ops for a hint whose nudge/mid no longer survive as adjacent points
   * in `pts` (e.g. compaction/reversal-collapse removed one) or whose
   * geometry doesn't match the assumed flow/cross-axis-aligned shape —
   * that corner just renders exactly as it would without this feature.
   * @param {number[][]} pts
   * @param {CornerRadius[]} cornerRadii
   * @param {{nudge:number[], mid:number[], channelId:string}[]} hints
   * @param {number} radiusGlobal - the configured corner_radius (target R)
   * @private
   */
  _buildBundleEntryReverseCurves(pts, cornerRadii, hints, radiusGlobal) {
    const idxByKey = new Map();
    for (let i = 0; i < pts.length; i++) idxByKey.set(this._ptKey(pts[i]), i);
    for (const hint of hints) {
      const nudgeIdx = idxByKey.get(this._ptKey(hint.nudge));
      const midIdx = idxByKey.get(this._ptKey(hint.mid));
      if (nudgeIdx === undefined || midIdx === undefined || midIdx !== nudgeIdx + 1) continue;
      if (nudgeIdx < 1 || midIdx > pts.length - 2) continue;
      const pPrev = pts[nudgeIdx - 1], nudge = pts[nudgeIdx], mid = pts[midIdx], pAfter = pts[midIdx + 1];
      // Structural assumption this construction relies on (always true by
      // how _pushBundledApproachLegs builds this leg triplet — see its own
      // docblock): pPrev->nudge and mid->pAfter are pure FLOW-axis moves,
      // nudge->mid is a pure CROSS-axis move. Verified, not assumed
      // blindly — a reshape pass that ever violated this would otherwise
      // silently produce a malformed curve.
      const horizontal = pPrev[1] === nudge[1] && mid[1] === pAfter[1];
      const vertical = pPrev[0] === nudge[0] && mid[0] === pAfter[0];
      if (!horizontal && !vertical) continue;
      const flow = horizontal ? 0 : 1;
      const cross = horizontal ? 1 : 0;
      if (nudge[cross] !== pPrev[cross] || mid[cross] !== pAfter[cross]) continue;
      const lenIn = Math.abs(nudge[flow] - pPrev[flow]);
      const lenOut = Math.abs(pAfter[flow] - mid[flow]);
      const crossDist = Math.abs(mid[cross] - nudge[cross]);
      if (lenIn <= 0 || lenOut <= 0 || crossDist <= 0) continue;
      const geo = reverseCurveGeometry(crossDist, radiusGlobal, lenIn, lenOut);
      if (!geo || !(geo.R > 0)) continue;
      const flowDirIn = Math.sign(nudge[flow] - pPrev[flow]);
      const flowDirOut = Math.sign(pAfter[flow] - mid[flow]);
      const crossDir = Math.sign(mid[cross] - nudge[cross]);
      const T1 = nudge.slice(); T1[flow] = nudge[flow] - flowDirIn * geo.flowHalf;
      const T2 = mid.slice(); T2[flow] = mid[flow] + flowDirOut * geo.flowHalf;
      const midCrossStep = crossDir * (geo.R * (1 - Math.cos(geo.theta)));
      const M1 = nudge.slice(); M1[cross] = nudge[cross] + midCrossStep;
      const M2 = mid.slice(); M2[cross] = mid[cross] - midCrossStep;
      // Sweep flags mirror the standard orthogonal-corner convention this
      // file already uses elsewhere (cross product of incoming/outgoing
      // direction vectors) — computed independently per arc from that
      // arc's OWN local vIn/vOut, which is what correctly makes arc2 the
      // mirror image of arc1 for a genuine S shape.
      const vInAtNudge = [nudge[0] - pPrev[0], nudge[1] - pPrev[1]];
      const vOutAtNudge = [mid[0] - nudge[0], mid[1] - nudge[1]];
      const sweep1 = (vInAtNudge[0] * vOutAtNudge[1] - vInAtNudge[1] * vOutAtNudge[0]) < 0 ? 0 : 1;
      const vInAtMid = vOutAtNudge;
      const vOutAtMid = [pAfter[0] - mid[0], pAfter[1] - mid[1]];
      const sweep2 = (vInAtMid[0] * vOutAtMid[1] - vInAtMid[1] * vOutAtMid[0]) < 0 ? 0 : 1;
      const shared = { R: geo.R, T1, M1, M2, T2, sweep1, sweep2, dResidual: geo.dResidual };
      cornerRadii[nudgeIdx - 1].radius = geo.R;
      cornerRadii[nudgeIdx - 1].reverseCurve = { ...shared, role: 'first' };
      cornerRadii[midIdx - 1].radius = geo.R;
      cornerRadii[midIdx - 1].reverseCurve = { ...shared, role: 'second' };
    }
  }

  _applyCornerRounding(routeResult, radiusGlobal, routeId = null, ownWidth = 0, perCornerRadius = null) {
    const pts = routeResult.pts;
    if (!Array.isArray(pts) || pts.length < 3) {
      return null;
    }
    const arcMin = 1;
    let arcCount = 0;
    let totalTrim = 0;
    const parts = [];
    let lastOut = pts[0].slice();
    parts.push(`M${lastOut[0]},${lastOut[1]}`);

    const cornerRadii = this._estimateCornerRadii(pts, radiusGlobal, routeId, ownWidth, { perCornerRadius });
    const bundleEntryHints = routeResult.meta?.bundleEntryHints;
    if (bundleEntryHints && bundleEntryHints.length && routeId) {
      this._buildBundleEntryReverseCurves(pts, cornerRadii, bundleEntryHints, radiusGlobal);
    }

    for (let i = 1; i < pts.length - 1; i++) {
      const pPrev = pts[i - 1];
      const p = pts[i];
      const pNext = pts[i + 1];
      const vIn = [p[0] - pPrev[0], p[1] - pPrev[1]];
      const vOut = [pNext[0] - p[0], pNext[1] - p[1]];

      // Get pre-calculated (possibly adjusted) radius for this corner
      const cornerData = cornerRadii[i - 1];

      // Reverse-curve pair (see _buildBundleEntryReverseCurves) — a
      // genuinely different shape than every other corner this loop
      // renders (two tangent arcs of a SHARED radius sweeping a partial
      // angle, not one arc inscribed at this single vertex), so it's
      // rendered directly here instead of falling into the generic
      // orthogonal/general-angle branches below.
      if (cornerData.reverseCurve) {
        const rc = cornerData.reverseCurve;
        if (rc.role === 'first') {
          if (rc.T1[0] !== lastOut[0] || rc.T1[1] !== lastOut[1]) {
            parts.push(`L${rc.T1[0]},${rc.T1[1]}`);
          }
          parts.push(`A${rc.R},${rc.R} 0 0 ${rc.sweep1} ${rc.M1[0]},${rc.M1[1]}`);
          arcCount++;
          totalTrim += rc.R;
          if (rc.dResidual > 0.01 && (rc.M1[0] !== rc.M2[0] || rc.M1[1] !== rc.M2[1])) {
            parts.push(`L${rc.M2[0]},${rc.M2[1]}`);
            lastOut = rc.M2.slice();
          } else {
            lastOut = rc.M1.slice();
          }
        } else {
          // role === 'second' — continues directly from wherever role
          // 'first' left off (M1 or M2) on the previous loop iteration;
          // no line-to needed first, `mid` itself is no longer a real
          // path point.
          parts.push(`A${rc.R},${rc.R} 0 0 ${rc.sweep2} ${rc.T2[0]},${rc.T2[1]}`);
          arcCount++;
          totalTrim += rc.R;
          lastOut = rc.T2.slice();
        }
        continue;
      }

      let r = cornerData.radius;
      const lenInNorm = cornerData.lenIn;
      const lenOutNorm = cornerData.lenOut;

      // Check if orthogonal (for special handling)
      const isOrth = (vIn[0] === 0 || vIn[1] === 0) && (vOut[0] === 0 || vOut[1] === 0) && !(vIn[0] === 0 && vIn[1] === 0) && !(vOut[0] === 0 && vOut[1] === 0) && !(Math.sign(vIn[0]) === Math.sign(vOut[0]) && vIn[0] !== 0) && !(Math.sign(vIn[1]) === Math.sign(vOut[1]) && vIn[1] !== 0);

      // Handle non-orthogonal corners with general angle rounding
      if (!isOrth) {
        if (lenInNorm < 0.01 || lenOutNorm < 0.01) {
          // Degenerate case - just draw to corner
          if (p[0] !== lastOut[0] || p[1] !== lastOut[1]) {
            parts.push(`L${p[0]},${p[1]}`);
            lastOut = p.slice();
          }
          continue;
        }

        const uIn = [vIn[0] / lenInNorm, vIn[1] / lenInNorm];
        const uOut = [vOut[0] / lenOutNorm, vOut[1] / lenOutNorm];

        if (r < arcMin) {
          if (p[0] !== lastOut[0] || p[1] !== lastOut[1]) {
            parts.push(`L${p[0]},${p[1]}`);
            lastOut = p.slice();
          }
          continue;
        }

        // Calculate angle between directions (incoming reversed to forward direction)
        const dot = (-uIn[0]) * uOut[0] + (-uIn[1]) * uOut[1];
        const angleRad = Math.acos(Math.max(-1, Math.min(1, dot)));
        const halfAngle = angleRad / 2;

        // Distance from corner to tangent points along each line
        const tangentDist = r / Math.tan(halfAngle);

        // Clamp tangent distance to available segment length
        const maxTrimIn = Math.min(tangentDist, lenInNorm - 1);
        const maxTrimOut = Math.min(tangentDist, lenOutNorm - 1);
        const actualTrim = Math.min(maxTrimIn, maxTrimOut);

        // If trim is too small, skip arc
        if (actualTrim < arcMin) {
          if (p[0] !== lastOut[0] || p[1] !== lastOut[1]) {
            parts.push(`L${p[0]},${p[1]}`);
            lastOut = p.slice();
          }
          continue;
        }

        // Calculate actual arc radius that fits
        const actualRadius = actualTrim * Math.tan(halfAngle);

        // Tangent points
        const pInTrim = [p[0] - uIn[0] * actualTrim, p[1] - uIn[1] * actualTrim];
        const pOutTrim = [p[0] + uOut[0] * actualTrim, p[1] + uOut[1] * actualTrim];

        // Line to trimmed incoming point
        if (pInTrim[0] !== lastOut[0] || pInTrim[1] !== lastOut[1]) {
          parts.push(`L${pInTrim[0]},${pInTrim[1]}`);
        }

        // Determine sweep direction using cross product
        const cross = vIn[0] * vOut[1] - vIn[1] * vOut[0];
        const sweep = cross > 0 ? 1 : 0;

        const largeArc = 0; // Corner rounding always uses small arc

        // Arc to trimmed outgoing point
        parts.push(`A${actualRadius},${actualRadius} 0 ${largeArc} ${sweep} ${pOutTrim[0]},${pOutTrim[1]}`);
        totalTrim += 2 * actualTrim;
        arcCount++;
        lastOut = pOutTrim;
        continue;
      }
      // For orthogonal segments - use pre-calculated radius
      if (r < arcMin) {
        if (p[0] !== lastOut[0] || p[1] !== lastOut[1]) {
          parts.push(`L${p[0]},${p[1]}`);
          lastOut = p.slice();
        }
        continue;
      }
      // Trim points
      let pInTrim = p.slice();
      if (vIn[0] !== 0) {
        pInTrim[0] = p[0] - Math.sign(vIn[0]) * r;
      } else {
        pInTrim[1] = p[1] - Math.sign(vIn[1]) * r;
      }
      let pOutTrim = p.slice();
      if (vOut[0] !== 0) {
        pOutTrim[0] = p[0] + Math.sign(vOut[0]) * r;
      } else {
        pOutTrim[1] = p[1] + Math.sign(vOut[1]) * r;
      }
      // Line to trimmed incoming point
      if (pInTrim[0] !== lastOut[0] || pInTrim[1] !== lastOut[1]) {
        parts.push(`L${pInTrim[0]},${pInTrim[1]}`);
      }
      // Determine sweep flag (clockwise vs counter-clockwise) using z of 2D cross
      const cross = vIn[0] * vOut[1] - vIn[1] * vOut[0];
      const sweep = cross < 0 ? 0 : 1;
      // Use small arc (90°) => large-arc-flag = 0
      parts.push(`A${r},${r} 0 0 ${sweep} ${pOutTrim[0]},${pOutTrim[1]}`);
      totalTrim += 2 * r;
      arcCount++;
      lastOut = pOutTrim;
    }
    // Last point
    const pEnd = pts[pts.length - 1];
    if (pEnd[0] !== lastOut[0] || pEnd[1] !== lastOut[1]) {
      parts.push(`L${pEnd[0]},${pEnd[1]}`);
    }
    // If no arcs applied, skip
    if (!arcCount) {
      return null;
    }
    const newResult = {
      ...routeResult,
      d: parts.join(' '),
      meta: {
        ...routeResult.meta,
        arc: {
          count: arcCount,
          trimPx: Math.round(totalTrim)
        }
      },
      // Exposed so computePath can thread it into _registerLineSegments —
      // see that function's own docblock for why other lines' clearance
      // checks need to know how far THIS line's own corners recede from
      // their sharp points, not just render them. Indexed against the raw
      // (pre-compaction) `pts` exactly as this function's own render loop
      // above consumes it (cornerRadii[i-1] for the corner at pts[i]).
      cornerRadii
    };
    return newResult;
  }

  /**
   * Replace sharp corners with a straight diagonal chamfer cut, sized and angled
   * like the elbow card's "diagonal-cap" corners (see
   * src/core/packs/components/elbows/index.js): at each orthogonal corner, the cut
   * length along the horizontal edge is `size * cos(angle)` and along the vertical
   * edge is `size * sin(angle)` — 45° gives a symmetric diagonal, 0°/90° collapses
   * onto one edge (no visible cut, i.e. "square"). Non-orthogonal corners (possible
   * with manual waypoints) fall back to a symmetric chamfer along the corner
   * bisector, ignoring angle.
   */
  _applyCornerBeveling(routeResult, sizeGlobal, angleDeg, routeId = null, perCornerRadius = null) {
    const pts = routeResult.pts;
    if (!Array.isArray(pts) || pts.length < 3) {
      return null;
    }
    const cutMin = 1;
    let cutCount = 0;
    let totalTrim = 0;
    const angleRad = (Number.isFinite(angleDeg) ? angleDeg : 45) * Math.PI / 180;
    const parts = [];
    let lastOut = pts[0].slice();
    parts.push(`M${lastOut[0]},${lastOut[1]}`);

    // Pre-calculate per-corner cut sizes (clamped to half-segment-length), with the
    // same consecutive-corner conflict scaling as _applyCornerRounding.
    const cornerSizes = [];
    for (let i = 1; i < pts.length - 1; i++) {
      const pPrev = pts[i - 1];
      const p = pts[i];
      const pNext = pts[i + 1];
      const lenIn = Math.hypot(p[0] - pPrev[0], p[1] - pPrev[1]);
      const lenOut = Math.hypot(pNext[0] - p[0], pNext[1] - p[1]);
      const target = (perCornerRadius && perCornerRadius[i - 1] != null) ? perCornerRadius[i - 1] : sizeGlobal;
      const size = Math.min(target, lenIn / 2, lenOut / 2);
      cornerSizes.push({ index: i, size, lenIn, lenOut });
    }
    for (let i = 0; i < cornerSizes.length - 1; i++) {
      const curr = cornerSizes[i];
      const next = cornerSizes[i + 1];
      if (next.index === curr.index + 1) {
        const segmentLength = curr.lenOut;
        const combinedTrim = curr.size + next.size;
        if (combinedTrim >= segmentLength * 0.70) {
          const scale = (segmentLength * 0.65) / combinedTrim;
          curr.size *= scale;
          next.size *= scale;
        }
      }
    }

    for (let i = 1; i < pts.length - 1; i++) {
      const pPrev = pts[i - 1];
      const p = pts[i];
      const pNext = pts[i + 1];
      const vIn = [p[0] - pPrev[0], p[1] - pPrev[1]];
      const vOut = [pNext[0] - p[0], pNext[1] - p[1]];
      const cornerData = cornerSizes[i - 1];
      const size = cornerData.size;

      if (size < cutMin || cornerData.lenIn < 0.01 || cornerData.lenOut < 0.01) {
        if (p[0] !== lastOut[0] || p[1] !== lastOut[1]) {
          parts.push(`L${p[0]},${p[1]}`);
          lastOut = p.slice();
        }
        continue;
      }

      const uIn = [vIn[0] / cornerData.lenIn, vIn[1] / cornerData.lenIn];
      const uOut = [vOut[0] / cornerData.lenOut, vOut[1] / cornerData.lenOut];
      const isOrth = (vIn[0] === 0 || vIn[1] === 0) && (vOut[0] === 0 || vOut[1] === 0);

      let inCut, outCut;
      if (isOrth) {
        const inIsHorizontal = vIn[1] === 0;
        inCut = inIsHorizontal ? size * Math.cos(angleRad) : size * Math.sin(angleRad);
        outCut = inIsHorizontal ? size * Math.sin(angleRad) : size * Math.cos(angleRad);
      } else {
        // General-angle corner: symmetric chamfer, angle not applicable.
        inCut = size;
        outCut = size;
      }

      const pInTrim = [p[0] - uIn[0] * inCut, p[1] - uIn[1] * inCut];
      const pOutTrim = [p[0] + uOut[0] * outCut, p[1] + uOut[1] * outCut];

      if (pInTrim[0] !== lastOut[0] || pInTrim[1] !== lastOut[1]) {
        parts.push(`L${pInTrim[0]},${pInTrim[1]}`);
      }
      parts.push(`L${pOutTrim[0]},${pOutTrim[1]}`);
      totalTrim += inCut + outCut;
      cutCount++;
      lastOut = pOutTrim;
    }

    const pEnd = pts[pts.length - 1];
    if (pEnd[0] !== lastOut[0] || pEnd[1] !== lastOut[1]) {
      parts.push(`L${pEnd[0]},${pEnd[1]}`);
    }
    if (!cutCount) {
      return null;
    }
    return {
      ...routeResult,
      d: parts.join(' '),
      meta: {
        ...routeResult.meta,
        bevel: {
          count: cutCount,
          trimPx: Math.round(totalTrim)
        }
      }
    };
  }

  _applySmoothing(routeResult, req) {
    const mode = req.smoothingMode;
    if (mode === 'none' || req.smoothingIterations <= 0) return null;
    let iters = Math.min(5, Math.max(1, req.smoothingIterations|0));
    if (!Array.isArray(routeResult.pts) || routeResult.pts.length < 3) return null;
    if (mode !== 'chaikin') return null; // only mode supported now
    let pts = routeResult.pts.map(p=>[p[0],p[1]]);
    // If arcs already applied we try to reconstruct polyline from original pts (already available)
    // Chaikin corner cutting
    for (let k=0; k<iters; k++) {
      const next = [pts[0]];
      for (let i=0;i<pts.length-1;i++){
        const p=pts[i], q=pts[i+1];
        const Q=[0.75*p[0]+0.25*q[0], 0.75*p[1]+0.25*q[1]];
        const R=[0.25*p[0]+0.75*q[0], 0.25*p[1]+0.75*q[1]];
        next.push(Q,R);
        if (next.length >= req.smoothingMaxPoints) break;
      }
      next.push(pts[pts.length-1]);
      pts = next;
      if (pts.length >= req.smoothingMaxPoints) break;
    }
    // Build path (polyline with many short segments)
    const d = pts.reduce((acc,p,i)=> acc + (i?` L${p[0]},${p[1]}`:`M${p[0]},${p[1]}`),'');
    const newMeta = {
      ...routeResult.meta,
      smooth: {
        mode,
        iterations: iters,
        points: pts.length,
        addedPoints: pts.length - routeResult.pts.length
      }
    };
    return { ...routeResult, d, pts, meta: newMeta };
  }
}

// Simple min-heap for A*
class MinHeap {
  constructor(){ this.a=[]; }
  push(n){ this.a.push(n); this._up(this.a.length-1); }
  pop(){
    if(!this.a.length) return null;
    const top=this.a[0];
    const last=this.a.pop();
    if(this.a.length){ this.a[0]=last; this._down(0); }
    return top;
  }
  isEmpty(){ return this.a.length===0; }
  _up(i){
    while(i>0){
      const p=(i-1)>>1;
      if(this.a[p].f <= this.a[i].f) break;
      [this.a[p],this.a[i]]=[this.a[i],this.a[p]];
      i=p;
    }
  }
  _down(i){
    const n=this.a.length;
    while(true){
      let l=i*2+1, r=l+1, m=i;
      if(l<n && this.a[l].f < this.a[m].f) m=l;
      if(r<n && this.a[r].f < this.a[m].f) m=r;
      if(m===i) break;
      [this.a[m],this.a[i]]=[this.a[i],this.a[m]];
      i=m;
    }
  }
}
