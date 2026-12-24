var cn=Object.defineProperty;var y=(t,l)=>cn(t,"name",{value:l,configurable:true});import{eV as hn}from"./lcards-main-DwGTr9sB.js";const fn=`/**
 * @fileoverview BorgAssaultGLWorker — WebGL2 draw thread for the Borg assault
 * intro (spike): the cube fires at sections of the dashboard, which are cut
 * out and pulled in, or blown to drifting shards, leaving holes onto space.
 *
 * Runs from a Blob URL, so it imports nothing. The main thread sends the layout
 * (borg-assault-layout.js) and the colours as 0-1 floats. The cube itself is a
 * model the page draws under this canvas (borg-model-layer.js). One pass,
 * straight onto the canvas, premultiplied alpha; only the pixels of holes,
 * pieces and beams are shaded (no full-screen pass):
 *   1. Holes: space behind each opened section, its scorched or glowing rim,
 *      and the cutting beam's trace round a section being cut.
 *   2. Pieces: cut sections on their way to the cube, shards adrift. Each shows a piece of
 *      LCARS interface (or console plating) laid out from its section's seed, with a
 *      molten cut edge (or a charred, glowing one); a cut piece is assimilated, Borg
 *      circuitry spreading from the edge the tractor beam holds, on its way in.
 *   3. Beams, bolts, tractor cones and glows, built on the CPU each frame.
 *
 * Messages in:
 *   { type: 'start',  canvas, layout, colors: { color, glow, palette }, options, reducedMotion }
 *     palette: four [r, g, b] for the pieces' LCARS faces; options.pieces 0 (interface) or 1 (plating)
 *   { type: 'resize', width, height }
 *   { type: 'layout', layout }   the screen changed: new places, the clock keeps running
 *   { type: 'palette', palette } the dashboard's colours, read again once the assimilation's have settled
 *   { type: 'motion', reduced }
 *   { type: 'stop' }
 * Messages out:
 *   { type: 'ready' }            WebGL2 is drawing
 *   { type: 'fallback', reason } no WebGL2 context, a shader failed, or the context was lost
 *   { type: 'stats', fps }       every 5 s while animating
 *   { type: 'diag', t, raf, timer } every second: frames drawn on rAF / on timers
 *
 * @module core/screen-effects/effects/BorgAssaultGLWorker
 */

(() => {

// ─── Shaders ──────────────────────────────────────────────────────────────────

const COMMON = \`#version 300 es
precision highp float;
// the hash below needs all 32 bits: a fragment shader's integers are 16-bit by default on tablets
precision highp int;
uniform vec2 u_res;
uniform float u_time;
uniform vec3 u_color;
uniform vec3 u_glow;
vec2 toClip(vec2 px) { return (px / u_res * 2.0 - 1.0) * vec2(1.0, -1.0); }
// An integer hash of the value's bits. Not the usual fract(sin(dot)) one: on a tablet
// (Adreno 619, A9+, 2026-12-22) that gave a lattice point a different value from each of
// the cells that share it, so the gas behind the holes showed hard seams along its grid.
float hash(vec2 p) {
    uvec2 q = floatBitsToUint(p) * uvec2(1597334673u, 3812015801u);
    uint n = (q.x ^ q.y) * 1597334673u;
    n ^= n >> 15; n *= 2246822519u; n ^= n >> 13;
    return float(n) * (1.0 / 4294967296.0);
}
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
\`;

const HOLE_VS = COMMON + \`
in vec2 a_center; in vec2 a_half; in vec2 a_corner; in float a_fire; in float a_open;
in float a_kind; in vec2 a_impact; in float a_seed;
out vec2 v_p; out vec2 v_px; out vec2 v_half; out vec2 v_imp;
out float v_fire; out float v_open; out float v_kind; out float v_seed;
const float MARGIN = 48.0;
void main() {
    v_p = a_corner * (a_half + (a_kind > 1.5 ? 0.0 : MARGIN));
    v_px = a_center + v_p;
    v_half = a_half; v_imp = a_kind > 1.5 ? a_impact : a_impact - a_center;
    v_fire = a_fire; v_open = a_open; v_kind = a_kind; v_seed = a_seed;
    // Nothing to draw before the shot
    gl_Position = u_time < a_fire ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(toClip(v_px), 0.0, 1.0);
}\`;

const HOLE_FS = COMMON + \`
uniform float u_cutMs;
uniform int u_backdrop;
uniform int u_endBackdrop;
uniform float u_endMs;
in vec2 v_p; in vec2 v_px; in vec2 v_half; in vec2 v_imp;
in float v_fire; in float v_open; in float v_kind; in float v_seed;
out vec4 o;
float sdRound(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// Borg lattice: traces on a grid, pads where they meet, light running through
vec3 lattice(vec2 px, float t) {
    vec3 c = vec3(0.0, 0.016, 0.009) + u_color * 0.05 * step(0.55, hash(floor(px / 84.0)));
    vec2 g = px / 28.0;
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = hash(id);
    float trace = 0.0;
    if (h > 0.35) trace = max(trace, 1.0 - smoothstep(0.03, 0.08, abs(f.y)));
    if (hash(id + 5.3) > 0.45) trace = max(trace, 1.0 - smoothstep(0.03, 0.08, abs(f.x)));
    float pulse = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(t * 0.002 - (id.x + id.y) * 0.55), 4.0);
    c += u_color * 0.5 * trace * pulse;
    if (h > 0.8) c += u_glow * (1.0 - smoothstep(0.1, 0.2, max(abs(f.x), abs(f.y)))) * pulse;
    return c;
}
// What shows through a hole: one picture across the screen, so the holes are windows onto it.
// kind: 0 stars and gas, 1 stars, 2 gas, 3 Borg lattice, 4 black
vec3 space(vec2 px, float t, int kind) {
    if (kind == 4) return vec3(0.0, 0.004, 0.002);
    if (kind == 3) return lattice(px, t);
    vec3 c = vec3(0.0, 0.01, 0.006);
    if (kind != 1) {
        // Drifting gas, so a hole is plainly not the dashboard's own dark background
        float gas = noise(px * 0.0035 + vec2(t * 0.00002, 0.0)) * noise(px * 0.009 - vec2(0.0, t * 0.00003));
        c += mix(u_color, vec3(0.1, 0.5, 0.6), 0.35) * (kind == 2 ? 1.1 : 0.4) * gas * gas;
    }
    if (kind == 2) return c;
    for (int i = 0; i < 2; i++) {
        float size = i == 0 ? 31.0 : 67.0;
        vec2 g = (px + vec2(t * (i == 0 ? 0.004 : 0.009), 0.0)) / size;
        vec2 id = floor(g) + float(i) * 37.0;
        float h = hash(id);
        if (h > 0.45) {
            vec2 at = (vec2(hash(id + 1.3), hash(id + 7.1)) - 0.5) * 0.7;
            float d = length(fract(g) - 0.5 - at) * size;
            float tw = 0.7 + 0.3 * sin(t * 0.0021 + h * 40.0);
            c += vec3(0.8, 1.0, 0.9) * tw * (0.25 + 1.5 * (h - 0.45) / 0.55) * exp(-d * d / (0.9 + float(i) * 2.2));
        }
    }
    return c;
}
void main() {
    float t = u_time;
    float age = t - v_open;
    float r = min(12.0, min(v_half.x, v_half.y) * 0.3);
    float d = sdRound(v_p, v_half, r);
    float edgeFade = 1.0 - smoothstep(30.0, 46.0, d);
    vec3 rgb = vec3(0.0);
    float a = 0.0;

    if (v_kind > 1.5) {
        // ── The ending: what is left of the screen goes, outward from the cube ──
        float x = clamp(age / u_endMs, 0.0, 1.0);
        float R = (length(u_res) + 200.0) * x * x * (3.0 - 2.0 * x);
        float f = length(v_px - v_imp) - R + (noise(v_px * 0.011 + 3.0) - 0.5) * 170.0 + (noise(v_px * 0.05) - 0.5) * 30.0;
        float inside = smoothstep(2.0, -2.0, f);
        float g = min(1.0, exp(-pow(f / 9.0, 2.0)) + 0.4 * exp(-abs(f) / 40.0)) * (1.0 - x * x);
        rgb = space(v_px, t, u_endBackdrop) * inside * (1.0 - g) + mix(u_glow, vec3(1.0), 0.5) * g;
        o = vec4(rgb, max(inside, g));
        return;
    }
    if (v_kind < 0.5) {
        // ── Cut: the beam's trace round the outline, then a clean hole ──
        vec2 b = v_half;
        vec2 q = clamp(v_p, -b, b);
        vec2 n = abs(v_p) / b;
        float s;
        if (n.y >= n.x) s = v_p.y < 0.0 ? (q.x + b.x) : (2.0 * b.x + 2.0 * b.y + (b.x - q.x));
        else s = v_p.x > 0.0 ? (2.0 * b.x + (q.y + b.y)) : (4.0 * b.x + 2.0 * b.y + (b.y - q.y));
        float tr = (t - v_fire) - s / (4.0 * (b.x + b.y)) * u_cutMs;   // ms since the beam passed here
        if (age >= 0.0) {
            float inside = smoothstep(1.0, -1.0, d);
            float lip = smoothstep(-9.0, 0.0, d);
            vec3 c = mix(space(v_px, t, u_backdrop), u_color * 0.16, lip * 0.85);
            rgb = c * inside; a = inside;
        }
        if (tr > 0.0) {
            float heat = 0.2 + 1.3 * exp(-tr / 420.0);
            float line = exp(-d * d / 5.0);
            float halo = exp(-abs(d) / 9.0) * 0.5 * exp(-tr / 900.0);
            vec3 hot = mix(u_glow, vec3(1.0), 0.8 * exp(-tr / 160.0));
            float g = min(1.0, line * heat + halo) * edgeFade;
            rgb = rgb * (1.0 - g) + hot * g;
            a = max(a, g);
        }
    } else {
        // ── Blast: a ragged hole burning outward from the hit, a scorched rim ──
        if (age < 0.0) discard;
        float rag = (noise(v_p * 0.045 + v_seed * 50.0) - 0.5) * 26.0 + (noise(v_p * 0.16 + v_seed * 9.0) - 0.5) * 9.0;
        float x = clamp(age / 420.0, 0.0, 1.0);
        float R = (length(v_half) * 1.2 + 40.0) * (1.0 - (1.0 - x) * (1.0 - x));
        float hole = max(d - 3.0 + rag * 0.4, length(v_p - v_imp) - R + rag);
        float inside = smoothstep(1.5, -1.5, hole);
        float heat = exp(-age / 1700.0);
        // Soot round the hole
        float soot = 0.6 * exp(-max(hole, 0.0) / 18.0) * (1.0 - inside) * edgeFade;
        a = soot;
        float lip = smoothstep(-10.0, 0.0, hole);
        vec3 c = mix(space(v_px, t, u_backdrop), u_color * 0.12, lip * 0.9);
        rgb = c * inside; a = max(a, inside);
        // The rim: white hot, then embers
        float ember = 0.55 + 0.45 * noise(v_p * 0.22 + vec2(t * 0.004, v_seed * 20.0));
        float g = min(1.0, exp(-abs(hole) / 4.5) * (0.22 + 1.7 * heat) * ember + exp(-abs(hole) / 16.0) * 0.6 * heat) * edgeFade;
        vec3 hot = mix(u_glow, vec3(1.0), 0.75 * exp(-age / 500.0));
        rgb = rgb * (1.0 - g) + hot * g;
        a = max(a, g);
    }
    o = vec4(rgb, a);
}\`;

const SHARD_VS = COMMON + \`
uniform float u_pullMs;
in vec2 a_center; in vec2 a_local; in vec2 a_uv; in vec2 a_q; in float a_start; in float a_kind;
in vec2 a_vel; in float a_spin; in float a_depth; in float a_seed; in vec2 a_size; in float a_sec;
out vec2 v_uv; out vec2 v_q; out float v_age; out float v_kind; out float v_face; out float v_fade; out float v_seed;
out vec2 v_size; out float v_sec; out vec2 v_dir; out float v_pull;
vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
void main() {
    float age = u_time - a_start;
    vec2 c = a_center;
    vec2 l = a_local;
    float fade = 1.0, face = 1.0;
    if (a_kind < 0.5) {
        // Lifted, then pulled into the cube faster and faster
        float x = clamp(age / u_pullMs, 0.0, 1.0);
        float lift = smoothstep(0.0, 0.18, x);
        float e = x < 0.18 ? 0.0 : pow((x - 0.18) / 0.82, 2.2);
        l = rot(l * mix(1.0 + 0.07 * lift, 0.03, e), a_spin * e);
        c = mix(a_center, a_vel, e) + vec2(0.0, -6.0 * lift * (1.0 - e));
        // Fades in over the real card while the beam finishes its round
        fade = smoothstep(-350.0, 0.0, age) * (1.0 - smoothstep(0.9, 1.0, x));
    } else {
        // Blown clear: each shard keeps going until it is off the screen. One coming
        // toward the viewer grows, speeds up and spins faster until it is past;
        // one going away shrinks to nothing
        float ts = max(age, 0.0) / 1000.0;
        float zoom = a_depth > 0.0 ? 1.0 / max(0.04, 1.0 - a_depth * 0.9 * ts) : 1.0 / (1.0 + -a_depth * 1.6 * ts);
        vec2 at = a_center + a_vel * (ts + 0.7 * (1.0 - exp(-2.0 * ts)));
        vec2 mid = u_res * 0.5;
        c = mid + (at - mid) * mix(1.0, zoom, 0.7);
        float turn = max(1.0, zoom);
        float tumble = (0.8 + 2.4 * a_seed) * ts * turn;
        face = cos(tumble);
        if (fract(a_seed * 7.0) > 0.5) l.x *= face; else l.y *= face;
        l = rot(l * zoom, a_spin * 1.6 * ts * turn);
        fade = step(0.0, age) * (1.0 - smoothstep(5.0, 9.0, zoom)) * smoothstep(0.12, 0.3, zoom);
    }
    v_uv = a_uv; v_q = a_q; v_age = age; v_kind = a_kind; v_face = face; v_fade = fade; v_seed = a_seed;
    v_size = a_size; v_sec = a_sec;
    // A cut piece: the way to the cube, in the section's own frame, and how far along the pull it is
    v_dir = a_kind < 0.5 ? normalize(a_vel - a_center + vec2(0.0001)) : vec2(0.0);
    v_pull = a_kind < 0.5 ? clamp(age / u_pullMs, 0.0, 1.0) : 0.0;
    gl_Position = fade <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(toClip(c + l), 0.0, 1.0);
}\`;

const SHARD_FS = COMMON + \`
uniform vec3 u_pal[4];
uniform int u_pieces;
in vec2 v_uv; in vec2 v_q; in float v_age; in float v_kind; in float v_face; in float v_fade; in float v_seed;
in vec2 v_size; in float v_sec; in vec2 v_dir; in float v_pull;
out vec4 o;
float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
vec3 pal(float h) {
    int i = int(floor(h * 3.999));
    return i == 0 ? u_pal[0] : i == 1 ? u_pal[1] : i == 2 ? u_pal[2] : u_pal[3];
}
// A piece of LCARS interface, laid out in the section's pixels from its seed: an elbow
// (top bar into a segmented side bar), rows of rounded buttons with dark labels, a readout
vec3 lcarsFace(vec2 uv, vec2 S, float s) {
    vec2 p = uv * S;
    float m = min(S.x, S.y);
    float bh = clamp(m * 0.11, 8.0, 30.0);
    float sw = clamp(S.x * 0.15, 16.0, 80.0);
    float r = bh * 0.9;
    float R = bh * 1.8;
    vec3 c = vec3(0.0);
    vec3 ca = pal(hash(vec2(s, 1.0)));
    // the elbow: top bar and side bar, a round outer corner, a filleted inner one
    float top = step(p.y, bh) * step(p.x, S.x - bh * 0.3);
    float side = step(p.x, sw);
    float inner = 0.0;
    if (p.x >= sw && p.x < sw + r && p.y >= bh && p.y < bh + r) inner = step(r, length(p - vec2(sw + r, bh + r)));
    float outer = (p.x < R && p.y < R) ? step(length(p - vec2(R)), R) : 1.0;
    float elbow = max(max(top, side), inner) * outer;
    // the top bar ends in a gap and a short rounded cap
    float capX = S.x - bh * 3.2;
    float cap = step(sdBox(p - vec2(S.x - bh * 1.4, bh * 0.5), vec2(bh * 1.1, bh * 0.5), bh * 0.5), 0.0);
    elbow *= 1.0 - step(capX, p.x) * top;
    c = mix(c, ca, elbow);
    c = mix(c, pal(hash(vec2(s, 4.0))), cap);
    // the side bar in segments of their own colours, black slits between
    if (side > 0.5 && p.y > bh + r) {
        float segH = bh * (2.0 + 1.5 * hash(vec2(s, 6.0)));
        float k = floor((p.y - bh - r) / segH);
        c = pal(hash(vec2(s, k + 7.0))) * (1.0 - step(fract((p.y - bh - r) / segH), 0.12));
        // a small number block at the foot of a segment
        float fy = fract((p.y - bh - r) / segH) * segH;
        c *= 1.0 - 0.85 * step(sw * 0.45, p.x) * step(p.x, sw * 0.9) * step(segH - bh * 0.75, fy) * step(fy, segH - bh * 0.3);
    }
    // rows of buttons in the space the elbow frames
    vec2 q = p - vec2(sw + r + bh * 0.7, bh + r * 0.6);
    vec2 area = S - vec2(sw + r + bh * 1.1, bh + r * 0.6 + bh * 0.4);
    if (q.x > 0.0 && q.y > 0.0 && q.x < area.x && q.y < area.y) {
        float rowH = bh * 1.3;
        float ri = floor(q.y / rowH);
        float fy = q.y - ri * rowH;
        float hr = hash(vec2(s * 7.0 + 1.0, ri));
        float len = area.x * (0.3 + 0.65 * hash(vec2(s * 3.0 + 2.0, ri)));
        float d = sdBox(vec2(q.x - len * 0.5, fy - rowH * 0.36), vec2(len * 0.5, rowH * 0.36), rowH * 0.36);
        float on = step(d, 0.0) * step(0.28, hr);
        float label = step(len - rowH * 3.0, q.x) * step(q.x, len - rowH * 0.7) * step(abs(fy - rowH * 0.36), rowH * 0.1);
        c = mix(c, pal(hash(vec2(s, ri + 13.0))) * (1.0 - 0.9 * label), on);
        // a readout beside a short button: blocks of "digits"
        float dx = q.x - len - rowH * 0.8;
        float dig = step(0.0, dx) * step(dx, rowH * 3.0) * step(0.55, hr) * step(fract(dx / (rowH * 0.6)), 0.7)
            * step(abs(fy - rowH * 0.36), rowH * 0.28);
        c = mix(c, pal(hash(vec2(s, 21.0))) * 0.9, dig);
    }
    return c;
}
// The back of a console: dark plating in panels, seams, a few lit conduits
vec3 platingFace(vec2 uv, vec2 S, float s) {
    vec2 p = uv * S;
    float cell = clamp(min(S.x, S.y) * 0.34, 28.0, 120.0);
    vec2 g = p / cell + vec2(hash(vec2(s, 2.0)), hash(vec2(s, 3.0)));
    vec2 id = floor(g), f = fract(g);
    float shade = 0.75 + 0.25 * hash(id + s);
    vec3 c = vec3(0.07, 0.075, 0.08) * shade + 0.02 * noise(p * 0.35);
    float seam = 1.0 - smoothstep(0.0, 0.04, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
    c *= 1.0 - 0.6 * seam;
    float rivet = step(length(f - 0.1), 0.03) + step(length(f - vec2(0.9, 0.1)), 0.03);
    c += 0.06 * rivet;
    float lit = step(0.7, hash(vec2(id.y, s * 5.0)));
    float conduit = lit * (1.0 - smoothstep(0.0, 0.035, abs(f.y - 0.5))) * (0.6 + 0.4 * sin(p.x * 0.05 + u_time * 0.004 + s * 9.0));
    c += u_glow * 0.55 * conduit;
    return c;
}
// Borg circuitry over a piece being assimilated
vec3 borgFace(vec2 uv, vec2 S, float s) {
    vec2 p = uv * S / 14.0;
    vec2 f = fract(p), id = floor(p);
    float h = hash(id + s);
    float line = (h < 0.5 ? step(abs(f.x - 0.5), 0.07) : step(abs(f.y - 0.5), 0.07)) * step(0.3, hash(id + 2.0));
    float node = step(length(f - 0.5), 0.16) * step(0.8, h);
    vec3 c = vec3(0.01, 0.03, 0.02) + u_color * 0.08;
    c += u_color * (0.6 * line + 1.0 * node) * (0.7 + 0.3 * sin(u_time * 0.006 + h * 6.28));
    return c;
}
vec3 hotColor(float h) {
    vec3 c = mix(vec3(0.45, 0.03, 0.0), vec3(1.0, 0.45, 0.08), smoothstep(0.0, 0.55, h));
    return mix(c, vec3(1.0, 0.95, 0.8), smoothstep(0.7, 1.0, h));
}
void main() {
    vec2 uv = v_uv;
    vec2 S = max(v_size, vec2(1.0));
    vec3 col = u_pieces == 1 ? platingFace(uv, S, v_sec) : lcarsFace(uv, S, v_sec);
    if (v_kind < 0.5) {
        // Assimilated on the way in: circuitry spreads from the edge the tractor beam holds
        float lead = dot(uv - 0.5, vec2(v_dir.x, v_dir.y));
        float front = 0.75 - 1.6 * smoothstep(0.1, 0.85, v_pull);
        float wob = (noise(uv * S / 22.0 + v_sec * 11.0) - 0.5) * 0.18;
        float taken = smoothstep(front - 0.02, front + 0.02, lead + wob);
        col = mix(col, borgFace(uv, S, v_sec), taken);
        col += u_color * 1.2 * exp(-pow((lead + wob - front) * 28.0, 2.0)) * step(0.05, v_pull) * step(v_pull, 0.97);
    }
    // The back of a tumbling shard is bare
    if (v_face < 0.0) col = vec3(0.06, 0.065, 0.07) + 0.03 * noise(uv * S * 0.2);
    col *= 0.45 + 0.55 * abs(v_face);
    // How far this pixel is from the piece's edge, in pixels
    vec2 fw = max(fwidth(v_q), vec2(1e-4));
    float e = min((1.0 - abs(v_q.x)) / fw.x, (1.0 - abs(v_q.y)) / fw.y);
    float flick = 0.75 + 0.5 * noise(vec2((v_q.x + v_q.y) * 9.0 + v_seed * 31.0, u_time * 0.012));
    if (v_kind < 0.5) {
        // Molten where the beam cut: white hot, cooling to a dull red as it goes
        float heat = exp(-max(v_age, 0.0) / 1100.0);
        float band = exp(-e / (1.5 + 4.0 * heat));
        col = mix(col, hotColor(heat * flick), clamp(band * (0.55 + heat), 0.0, 1.0));
    } else {
        // Blown off: a charred edge with embers on it, dying down
        float heat = exp(-max(v_age, 0.0) / 1600.0);
        col *= 1.0 - 0.75 * exp(-e / 5.0);
        float ember = exp(-e / 1.6) * step(0.45, noise(vec2((v_q.x - v_q.y) * 14.0, v_seed * 17.0)));
        col += hotColor(heat * flick) * ember * (0.25 + 1.2 * heat);
    }
    float a = v_fade * 0.97;
    o = vec4(min(col, vec3(1.0)) * a, a);
}\`;

// Beams, bolts, tractor cones and glows. a_uv: x along 0-1, y across -1..1 (glows: both -1..1)
const BEAM_VS = COMMON + \`
in vec2 a_pos; in vec2 a_uv; in float a_kind; in float a_alpha;
out vec2 v_uv; out float v_kind; out float v_alpha;
void main() {
    v_uv = a_uv; v_kind = a_kind; v_alpha = a_alpha;
    gl_Position = vec4(toClip(a_pos), 0.0, 1.0);
}\`;

const BEAM_FS = COMMON + \`
in vec2 v_uv; in float v_kind; in float v_alpha;
out vec4 o;
void main() {
    float y = abs(v_uv.y);
    vec3 c;
    float a;
    if (v_kind < 0.5) {
        // Cutting beam: a white core in a flickering sheath
        float core = exp(-pow(y / 0.16, 2.0));
        float flick = 0.75 + 0.25 * noise(vec2(v_uv.x * 30.0 - u_time * 0.03, u_time * 0.02));
        a = min(1.0, core + exp(-y * 3.2) * 0.55 * flick);
        c = mix(u_glow, vec3(1.0), core * 0.85);
    } else if (v_kind < 1.5) {
        // Tractor cone: soft, with bands running back to the cube
        float bands = 0.6 + 0.4 * sin(v_uv.x * 46.0 + u_time * 0.018);
        a = pow(1.0 - y, 1.6) * 0.3 * bands;
        c = mix(u_color, u_glow, 0.7);
    } else if (v_kind < 2.5) {
        // Bolt: a tapered slug of light
        float core = exp(-pow(y / 0.28, 2.0));
        a = min(1.0, core + exp(-y * 2.6) * 0.5) * sin(3.14159 * clamp(v_uv.x, 0.0, 1.0));
        c = mix(u_glow, vec3(1.0), core * 0.9);
    } else {
        float r = length(v_uv);
        a = min(1.0, exp(-r * r * 5.0) + exp(-r * r * 40.0));
        c = mix(u_glow, vec3(1.0), exp(-r * r * 26.0));
    }
    a *= v_alpha;
    o = vec4(c * a, a);
}\`;

// ─── GL helpers ───────────────────────────────────────────────────────────────

function _compile(gl, vs, fs) {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
            throw new Error('shader: ' + gl.getShaderInfoLog(sh));
        }
        gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(prog));
    return prog;
}

/** Quads: 4 vertices each, two triangles */
function _quadIndices(n) {
    const idx = new Uint32Array(n * 6);
    for (let i = 0; i < n; i++) {
        const v = i * 4;
        idx.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], i * 6);
    }
    return idx;
}

/**
 * A vertex array of quads from interleaved floats. \`attrs\` lists [name, size]
 * in order. \`data\` a Float32Array, or a number of quads for a buffer filled
 * each frame.
 */
function _quads(gl, prog, data, attrs) {
    const floats = attrs.reduce((n, [, size]) => n + size, 0);
    const dynamic = typeof data === 'number';
    const quads = dynamic ? data : data.length / floats / 4;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    if (dynamic) gl.bufferData(gl.ARRAY_BUFFER, quads * 4 * floats * 4, gl.DYNAMIC_DRAW);
    else gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    let offset = 0;
    for (const [name, size] of attrs) {
        const loc = gl.getAttribLocation(prog, name);
        if (loc >= 0) {
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, floats * 4, offset);
        }
        offset += size * 4;
    }
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, _quadIndices(quads), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, buf, ib, quads, floats };
}

const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];

/** Holes: 12 floats a vertex */
function _holeData(targets) {
    const verts = new Float32Array(targets.length * 4 * 12);
    let v = 0;
    for (const t of targets) {
        for (const [cx, cy] of CORNERS) {
            verts.set([t.x, t.y, t.hw, t.hh, cx, cy, t.fireAt, t.openAt, t.mode, t.ix, t.iy, t.seed], v);
            v += 12;
        }
    }
    return verts;
}

/** Pieces: 18 floats a vertex */
function _shardData(shards) {
    const verts = new Float32Array(shards.length * 4 * 18);
    let v = 0;
    for (const s of shards) {
        for (let i = 0; i < 4; i++) {
            verts.set([s.x, s.y, s.corners[i * 2], s.corners[i * 2 + 1], s.uv[i * 2], s.uv[i * 2 + 1],
                CORNERS[i][0], CORNERS[i][1], s.start, s.kind, s.vx, s.vy, s.spin, s.depth, s.seed,
                s.sw ?? 200, s.sh ?? 150, s.sec ?? s.seed], v);
            v += 18;
        }
    }
    return verts;
}

/** The point a fraction f of the way round a rectangle (borg-assault-layout.js perimeterPoint) */
function _perimeter(cx, cy, hw, hh, f) {
    let s = Math.min(1, Math.max(0, f)) * 4 * (hw + hh);
    if (s <= 2 * hw) return [cx - hw + s, cy - hh];
    s -= 2 * hw;
    if (s <= 2 * hh) return [cx + hw, cy - hh + s];
    s -= 2 * hh;
    if (s <= 2 * hw) return [cx + hw - s, cy + hh];
    s -= 2 * hw;
    return [cx - hw, cy + hh - s];
}

// ─── Frame scheduling ─────────────────────────────────────────────────────────
// As in BorgAssimilationGLWorker.js: a worker's requestAnimationFrame can stall
// while the page still draws (Android WebView kiosks). Until this worker's rAF
// has fired once, a timer draws a frame whenever rAF has not come for 250 ms;
// once rAF has fired it is trusted and the timers stop.

let _rafWorks = false;
let _rafFrames = 0;
let _timerFrames = 0;
let _diagTimer = null;
const _diagT0 = performance.now();
let _lastRafAt = performance.now();
let _pendingRaf = null;
let _pendingCb = null;
let _frameTimer = null;

function _onRaf(t) {
    _pendingRaf = null;
    _rafWorks = true;
    _lastRafAt = performance.now();
    if (_frameTimer !== null) { clearTimeout(_frameTimer); _frameTimer = null; }
    const cb = _pendingCb;
    _pendingCb = null;
    if (cb) { _rafFrames++; cb(t); }
}

function _onFrameTimer() {
    _frameTimer = null;
    const cb = _pendingCb;
    _pendingCb = null;
    if (cb) { _timerFrames++; cb(performance.now()); }
}

function _requestFrame(cb) {
    _pendingCb = cb;
    if (_diagTimer === null) {
        _diagTimer = setInterval(() => self.postMessage({ type: 'diag', t: Math.round(performance.now() - _diagT0), raf: _rafFrames, timer: _timerFrames }), 1000);
    }
    if (_pendingRaf === null) _pendingRaf = requestAnimationFrame(_onRaf);
    if (!_rafWorks && _frameTimer === null) {
        const stalled = performance.now() - _lastRafAt >= 250;
        _frameTimer = setTimeout(_onFrameTimer, stalled ? 50 : 250);
    }
    return 1;
}

function _cancelFrame(_id) {
    _pendingCb = null;
    if (_diagTimer !== null) { clearInterval(_diagTimer); _diagTimer = null; }
    if (_pendingRaf !== null) { cancelAnimationFrame(_pendingRaf); _pendingRaf = null; }
    if (_frameTimer !== null) { clearTimeout(_frameTimer); _frameTimer = null; }
}

// ─── Worker state ─────────────────────────────────────────────────────────────

let _canvas = null;
let _gl = null;
let _rafId = null;
let _running = false;
let _reduced = false;
let _draw = null;
/** Replace the layout (set by _start) */
let _setLayout = (_layout) => {};
/** Replace the pieces' palette (set by _start) */
let _setPalette = (_palette) => {};

function _fallback(reason) {
    _running = false;
    if (_rafId !== null) { _cancelFrame(_rafId); _rafId = null; }
    self.postMessage({ type: 'fallback', reason: String(reason) });
}

function _start(canvas, layout, colors, options) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) { _fallback('no webgl2 context'); return; }
    _gl = gl;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); _fallback('context lost'); });

    const hole = _compile(gl, HOLE_VS, HOLE_FS);
    const shard = _compile(gl, SHARD_VS, SHARD_FS);
    const beam = _compile(gl, BEAM_VS, BEAM_FS);

    // The layout's meshes, built again when the screen changes (a 'layout' message)
    let targets = layout.targets;
    let unit = layout.cube.unit;
    let holeMesh = null, shardMesh = null;
    const drop = (m) => { if (m) { gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.buf); gl.deleteBuffer(m.ib); } };
    const build = () => {
        targets = layout.targets;
        unit = layout.cube.unit;
        // The ending is one more 'hole', over the whole screen, after the rest
        const endAt = Number.isFinite(layout.endAt) ? layout.endAt : -1;
        const holes = endAt < 0 ? targets : [...targets, { x: layout.width / 2, y: layout.height / 2, hw: layout.width / 2 + 4, hh: layout.height / 2 + 4, fireAt: endAt, openAt: endAt, mode: 2, ix: layout.cube.x, iy: layout.cube.y, seed: 0 }];
        drop(holeMesh); drop(shardMesh);
        holeMesh = _quads(gl, hole, _holeData(holes), [['a_center', 2], ['a_half', 2], ['a_corner', 2],
            ['a_fire', 1], ['a_open', 1], ['a_kind', 1], ['a_impact', 2], ['a_seed', 1]]);
        shardMesh = _quads(gl, shard, _shardData(layout.shards), [['a_center', 2], ['a_local', 2], ['a_uv', 2], ['a_q', 2],
            ['a_start', 1], ['a_kind', 1], ['a_vel', 2], ['a_spin', 1], ['a_depth', 1], ['a_seed', 1], ['a_size', 2], ['a_sec', 1]]);
    };
    build();
    _setLayout = (next) => { layout = next; build(); if (_reduced) _redraw(); };
    const BEAM_QUADS = 96;
    const beamMesh = _quads(gl, beam, BEAM_QUADS, [['a_pos', 2], ['a_uv', 2], ['a_kind', 1], ['a_alpha', 1]]);
    const beamData = new Float32Array(BEAM_QUADS * 4 * 6);

    const uniforms = (prog, names) => Object.fromEntries(names.map(n => [n, gl.getUniformLocation(prog, n)]));
    const common = ['u_res', 'u_time', 'u_color', 'u_glow'];
    const uHole = uniforms(hole, [...common, 'u_cutMs', 'u_backdrop', 'u_endBackdrop', 'u_endMs']);
    const uShard = uniforms(shard, [...common, 'u_pullMs', 'u_pal', 'u_pieces']);
    const uBeam = uniforms(beam, common);

    const { cutMs, pullMs, boltMs } = options;
    // The dashboard's four role colours, for the pieces' LCARS faces (12 floats)
    const palette = new Float32Array((colors.palette && colors.palette.length === 4 ? colors.palette : [colors.color, colors.glow, colors.color, colors.glow]).flat());
    _setPalette = (next) => { if (Array.isArray(next) && next.length === 4) { palette.set(next.flat()); if (_reduced) _redraw(); } };
    const startT = performance.now();
    let frames = 0, statsAt = startT;
    let readySent = false;

    const setCommon = (u, w, h, time) => {
        gl.uniform2f(u.u_res, w, h);
        gl.uniform1f(u.u_time, time);
        gl.uniform3fv(u.u_color, colors.color);
        gl.uniform3fv(u.u_glow, colors.glow);
    };

    // ── Beams: quads for this frame ──
    let bq = 0;
    /** A strip from a to b, half widths wa and wb */
    const seg = (ax, ay, bx, by, wa, wb, kind, alpha) => {
        if (bq >= BEAM_QUADS || alpha <= 0) return;
        let dx = bx - ax, dy = by - ay;
        const len = Math.hypot(dx, dy);
        if (len < 0.5) return;
        dx /= len; dy /= len;
        beamData.set([
            ax + dy * wa, ay - dx * wa, 0, -1, kind, alpha,
            ax - dy * wa, ay + dx * wa, 0, 1, kind, alpha,
            bx + dy * wb, by - dx * wb, 1, -1, kind, alpha,
            bx - dy * wb, by + dx * wb, 1, 1, kind, alpha,
        ], bq * 24);
        bq++;
    };
    const glow = (x, y, radius, alpha) => {
        if (bq >= BEAM_QUADS || alpha <= 0) return;
        beamData.set([
            x - radius, y - radius, -1, -1, 3, alpha,
            x + radius, y - radius, 1, -1, 3, alpha,
            x - radius, y + radius, -1, 1, 3, alpha,
            x + radius, y + radius, 1, 1, 3, alpha,
        ], bq * 24);
        bq++;
    };
    const buildBeams = (time) => {
        bq = 0;
        for (const t of targets) {
            const since = time - t.fireAt;
            if (since < -250) continue;
            // The emitter charges before it fires
            if (since < 0) { glow(t.ex, t.ey, unit * 0.2, 1 + since / 250); continue; }
            if (t.mode === 0) {
                if (since < cutMs) {
                    const [hx, hy] = _perimeter(t.x, t.y, t.hw, t.hh, since / cutMs);
                    seg(t.ex, t.ey, hx, hy, 9, 7, 0, 1);
                    glow(hx, hy, 30 + 8 * Math.sin(time * 0.05), 1);
                    glow(t.ex, t.ey, unit * 0.24, 1);
                }
                const pull = (time - t.openAt) / pullMs;
                if (pull >= 0 && pull < 1) {
                    // The piece's place and size: SHARD_VS, kind 0
                    const lift = Math.min(1, pull / 0.18);
                    const e = pull < 0.18 ? 0 : Math.pow((pull - 0.18) / 0.82, 2.2);
                    const cx = t.x + (t.ex - t.x) * e, cy = t.y + (t.ey - t.y) * e - 6 * lift * (1 - e);
                    const sc = (1 + 0.07 * lift) * (1 - e) + 0.03 * e;
                    const a = Math.min(1, pull / 0.1) * (1 - Math.max(0, (pull - 0.85) / 0.15));
                    seg(t.ex, t.ey, cx, cy, unit * 0.1, Math.max(t.hw, t.hh) * sc * 1.05, 1, a);
                    glow(t.ex, t.ey, unit * (0.22 + 0.25 * e), a);
                }
            } else {
                if (since < boltMs) {
                    const f = since / boltMs;
                    const f0 = Math.max(0, f - 0.4), f1 = Math.min(1, f + 0.08);
                    seg(t.ex + (t.ix - t.ex) * f0, t.ey + (t.iy - t.ey) * f0, t.ex + (t.ix - t.ex) * f1, t.ey + (t.iy - t.ey) * f1, 16, 16, 2, 1);
                    glow(t.ex, t.ey, unit * 0.3, 1 - f * 0.5);
                }
                const hit = (time - t.openAt) / 520;
                if (hit >= 0 && hit < 1) {
                    glow(t.ix, t.iy, (60 + Math.hypot(t.hw, t.hh) * 1.5) * (0.35 + 0.65 * Math.sqrt(hit)), (1 - hit) * (1 - hit));
                    glow(t.ex, t.ey, unit * 0.3, 0.5 * (1 - hit));
                }
            }
        }
        return bq;
    };

    _draw = (now) => {
        if (!_running || gl.isContextLost()) return;
        const w = Math.max(1, canvas.width), h = Math.max(1, canvas.height);
        const time = _reduced ? layout.settledAt : now - startT;

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

        if (holeMesh.quads) {
            gl.useProgram(hole);
            setCommon(uHole, w, h, time);
            gl.uniform1f(uHole.u_cutMs, cutMs);
            gl.uniform1i(uHole.u_backdrop, options.backdrop | 0);
            gl.uniform1i(uHole.u_endBackdrop, options.endBackdrop | 0);
            gl.uniform1f(uHole.u_endMs, options.endMs);
            gl.bindVertexArray(holeMesh.vao);
            // Once the ending has crossed the whole screen it covers every hole: draw it alone
            const covered = Number.isFinite(layout.endAt) && layout.endAt >= 0 && time > layout.endAt + options.endMs;
            const first = covered ? holeMesh.quads - 1 : 0;
            gl.drawElements(gl.TRIANGLES, (holeMesh.quads - first) * 6, gl.UNSIGNED_INT, first * 6 * 4);
        }
        if (shardMesh.quads) {
            gl.useProgram(shard);
            setCommon(uShard, w, h, time);
            gl.uniform1f(uShard.u_pullMs, pullMs);
            gl.uniform3fv(uShard.u_pal, palette);
            gl.uniform1i(uShard.u_pieces, options.pieces === 1 ? 1 : 0);
            gl.bindVertexArray(shardMesh.vao);
            gl.drawElements(gl.TRIANGLES, shardMesh.quads * 6, gl.UNSIGNED_INT, 0);
        }
        const n = buildBeams(time);
        if (n) {
            gl.useProgram(beam);
            setCommon(uBeam, w, h, time);
            gl.bindVertexArray(beamMesh.vao);
            gl.bindBuffer(gl.ARRAY_BUFFER, beamMesh.buf);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, beamData, 0, n * 24);
            gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_INT, 0);
        }
        gl.bindVertexArray(null);

        if (!readySent) { readySent = true; self.postMessage({ type: 'ready' }); }
        if (_reduced) { _rafId = null; return; }
        frames++;
        if (now - statsAt >= 5000) {
            self.postMessage({ type: 'stats', fps: Math.round((frames * 1000) / (now - statsAt)) });
            frames = 0; statsAt = now;
        }
        _rafId = _requestFrame(_draw);
    };

    _rafId = _requestFrame(_draw);
}

function _redraw() {
    if (!_running || !_draw) return;
    if (_rafId !== null) _cancelFrame(_rafId);
    _rafId = _requestFrame(_draw);
}

// ─── Message handler ──────────────────────────────────────────────────────────

self.onmessage = (e) => {
    const { type } = e.data;

    if (type === 'start') {
        _canvas = e.data.canvas;
        _running = true;
        _reduced = !!e.data.reducedMotion;
        try {
            _start(_canvas, e.data.layout, e.data.colors, e.data.options);
        } catch (err) {
            _fallback(err && err.message ? err.message : err);
        }
        return;
    }

    if (type === 'resize') {
        if (_canvas) {
            _canvas.width = Math.max(1, e.data.width);
            _canvas.height = Math.max(1, e.data.height);
        }
        if (_reduced) _redraw();
        return;
    }

    if (type === 'layout') {
        _setLayout(e.data.layout);
        return;
    }

    if (type === 'palette') {
        _setPalette(e.data.palette);
        return;
    }

    if (type === 'motion') {
        _reduced = !!e.data.reduced;
        _redraw();
        return;
    }

    if (type === 'stop') {
        _running = false;
        if (_rafId !== null) { _cancelFrame(_rafId); _rafId = null; }
        if (_gl && !_gl.isContextLost()) {
            _gl.clearColor(0, 0, 0, 0);
            _gl.clear(_gl.COLOR_BUFFER_BIT);
        }
    }
};

})();
`,un=1150,dn=1700,_n=240,pn=3e3,mn=64,vn=420,gn=2800,An=Object.freeze({mixed:0,stars:1,gas:2,lattice:3,black:4}),j=Object.freeze({at:[.5,.36],unit:.17,camD:3.3,boxUnits:5});function xn(t,l,u,o=Math.random){let s=(t??[]).map(a=>{const i=Math.max(0,a.x),f=Math.max(0,a.y),_=Math.min(l,a.x+a.w),d=Math.min(u,a.y+a.h);return{x:i,y:f,w:_-i,h:d-f}}).filter(a=>a.w>=44&&a.h>=44);const r=y((a,i)=>a!==i&&i.x>=a.x-2&&i.y>=a.y-2&&i.x+i.w<=a.x+a.w+2&&i.y+i.h<=a.y+a.h+2,"holds");s=s.filter(a=>s.filter(i=>r(a,i)).length<2),s=s.filter(a=>!s.some(i=>r(i,a)&&!(r(a,i)&&s.indexOf(i)>s.indexOf(a))));const c=Math.max(240,l*.26),h=Math.max(200,u*.3),M=[];for(const a of s)M.push(...Y(a,c,h,0,o));return M.length>=6?M:yn(l,u,o)}y(xn,"assaultSections");function Y(t,l,u,o,e){const r=[],c=[t];for(;c.length&&r.length<400;){const h=c.pop(),M=h.w/l,a=h.h/u,i=M>=a?"w":"h",f=h[i];if(Math.max(M,a)<=1||f<44*2+o){r.push(h);continue}const _=Math.max(44,f*.3),d=Math.min(f-44-o,f*.7),A=_+e()*Math.max(0,d-_),R={...h},S={...h};i==="w"?(R.w=A,S.x=h.x+A+o,S.w=h.w-A-o):(R.h=A,S.y=h.y+A+o,S.h=h.h-A-o),c.push(R,S)}return r}y(Y,"cutUneven");function an(t,l,u=44){const o=Math.max(t.x,l.x),e=Math.max(t.y,l.y),s=Math.min(t.x+t.w,l.x+l.w),r=Math.min(t.y+t.h,l.y+l.h);return s<=o||r<=e?[t]:[{x:t.x,y:t.y,w:t.w,h:e-t.y},{x:t.x,y:r,w:t.w,h:t.y+t.h-r},{x:t.x,y:e,w:o-t.x,h:r-e},{x:s,y:e,w:t.x+t.w-s,h:r-e}].filter(c=>c.w>=u&&c.h>=u&&c.w>0&&c.h>0)}y(an,"subtractRect");function bn(t,l,u){let e=[{x:0,y:0,w:t,h:l}];for(const s of u){const r=[];for(const c of e)r.push(...an(c,s,0));e=r.filter(c=>c.w>=44&&c.h>=44),e.length>300&&(e=e.sort((c,h)=>h.w*h.h-c.w*c.h).slice(0,300))}return e}y(bn,"freeRects");function yn(t,l,u=Math.random){const o=Math.max(8,Math.min(t,l)*.012);return Y({x:o,y:o,w:t-o*2,h:l-o*2},Math.max(160,t*.36),Math.max(140,l*.4),o,u)}y(yn,"dashboardSections");function Sn(t,l,u,o={}){const e=hn(o.seed),s=Math.max(1,t),r=Math.max(1,l),c=y((n,p,m,w)=>{const k=Number(n);return Number.isFinite(k)?Math.min(m,Math.max(p,k)):w},"num"),h=o.extent!=="part",M=c(o.portion,10,90,50)/100,a=c(o.interval,250,5e3,1e3),i=o.attack==="blast"||o.attack==="mixed"?o.attack:"cut",f=Math.min(s,r)*j.unit,_={x:s*j.at[0],y:r*j.at[1],unit:f},d={x0:_.x-f*1.5,x1:_.x+f*1.5,y0:_.y-f*1.9,y1:_.y+f*1.1},A=y(n=>{const p=Math.max(0,Math.min(n.x+n.w,d.x1)-Math.max(n.x,d.x0)),m=Math.max(0,Math.min(n.y+n.h,d.y1)-Math.max(n.y,d.y0));return p*m<=n.w*n.h*.1},"clear"),R=xn(u,s,r,e),S={x:d.x0,y:d.y0,w:d.x1-d.x0,h:d.y1-d.y0},b=[];for(const n of R)b.push(...A(n)?[n]:an(n,S));if(h){const n=Math.max(240,s*.26),p=Math.max(200,r*.3);for(const m of bn(s,r,[...R,S]))b.push(...Y(m,n,p,0,e))}for(let n=b.length-1;n>0;n--){const p=Math.floor(e()*(n+1));[b[n],b[p]]=[b[p],b[n]]}const Q=500,H=[],N=[];let O=Q+pn*.8,C=O;const on=h?b.length:Math.max(1,Math.min(b.length-1,Math.round(b.length*M))),sn=b.slice(0,Math.min(mn,on));for(const n of sn){const p=i==="mixed"?e()<.5?0:1:i==="blast"?1:0,m=n.w/2,w=n.h/2,k=n.x+m,D=n.y+w,ln=Math.sign(k-_.x)||1,X=_.x+ln*f*(.15+e()*.75),K=_.y+f*(-.35+e()*1),J=k+(e()-.5)*m*.8,Z=D+(e()-.5)*w*.8,z=O,I=p===0?z+un+120:z+_n,P=e();if(H.push({x:k,y:D,hw:m,hh:w,mode:p,fireAt:z,openAt:I,ex:X,ey:K,ix:J,iy:Z,seed:P}),C=Math.max(C,I+(p===0?dn:1500)),p===0)N.push({x:k,y:D,corners:[-m,-w,m,-w,-m,w,m,w],uv:[0,0,1,0,0,1,1,1],kind:0,start:I,vx:X,vy:K,spin:(e()-.5)*1.6,depth:0,seed:e(),sec:P,sw:n.w,sh:n.h});else if(N.length<vn-16){const F=Math.min(4,Math.max(2,Math.round(n.w/90))),T=Math.min(4,Math.max(2,Math.round(n.h/80))),q=[];for(let v=0;v<=F;v++){q.push([]);for(let g=0;g<=T;g++){const x=v>0&&v<F?(e()-.5)*(n.w/F)*.55:0,B=g>0&&g<T?(e()-.5)*(n.h/T)*.55:0;q[v].push([n.x+n.w*v/F+x,n.y+n.h*g/T+B])}}for(let v=0;v<F;v++)for(let g=0;g<T;g++){const x=[q[v][g],q[v+1][g],q[v][g+1],q[v+1][g+1]],B=(x[0][0]+x[1][0]+x[2][0]+x[3][0])/4,V=(x[0][1]+x[1][1]+x[2][1]+x[3][1])/4,G=B-J,W=V-Z,E=Math.hypot(G,W)||1,$=70+e()*190,nn=(e()-.5)*.9,en=Math.cos(nn),tn=Math.sin(nn);N.push({x:B,y:V,corners:x.flatMap(L=>[L[0]-B,L[1]-V]),uv:x.flatMap(L=>[(L[0]-n.x)/n.w,(L[1]-n.y)/n.h]),kind:1,start:I+Math.min(220,E*.5),vx:(G/E*en-W/E*tn)*$,vy:(G/E*tn+W/E*en)*$,spin:(e()-.5)*2.4,depth:e()*.95-.45,seed:e(),sec:P,sw:n.w,sh:n.h})}}O+=a*Math.max(.33,1-H.length*.05)*(.75+e()*.5)}const U=h&&o.ending!=="none"?C+400:1/0,rn=Number.isFinite(U)?U+gn+600:C+2500;return{width:s,height:r,cube:_,cubeAt:Q,targets:H,shards:N,endAt:U,settledAt:rn}}y(Sn,"buildBorgAssaultLayout");const kn=fn;export{An as ASSAULT_BACKDROPS,_n as ASSAULT_BOLT_MS,j as ASSAULT_CUBE,un as ASSAULT_CUT_MS,gn as ASSAULT_END_MS,dn as ASSAULT_PULL_MS,kn as assaultWorkerSource,Sn as buildBorgAssaultLayout};
//# sourceMappingURL=borg-assault-sources-C-fe2ViQ.js.map
