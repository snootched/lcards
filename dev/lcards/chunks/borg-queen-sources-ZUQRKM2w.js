var J=Object.defineProperty;var b=(o,l)=>J(o,"name",{value:l,configurable:true});import{eV as Z}from"./lcards-main-DwGTr9sB.js";const $=`/**
 * @fileoverview BorgQueenGLWorker — WebGL2 draw thread for the Borg Queen intro
 * (spike): the Queen is lowered on cables and docks her spine into a socket in
 * the dashboard; tendrils spread from it and sections open onto alcoves.
 *
 * Runs from a Blob URL, so it imports nothing. The main thread sends the layout
 * (borg-queen-layout.js) and the colours as 0-1 floats. The Queen is a model
 * the page draws over this canvas (borg-model-layer.js). One pass onto the
 * canvas, premultiplied alpha:
 *   1. Panels: the darkening behind the Queen, the alcoves, the socket.
 *   2. Tendrils from the socket (the tendril intro's strips).
 *   3. The hoist cables and the docking flash, built on the CPU each frame.
 *
 * Messages as BorgAssaultGLWorker.js.
 *
 * @module core/screen-effects/effects/BorgQueenGLWorker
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
// Hue rotation in YIQ space (degrees)
vec3 hueShift(vec3 c, float deg) {
    const mat3 toYIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
    const mat3 toRGB = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
    vec3 yiq = toYIQ * c;
    float a = radians(deg);
    float ca = cos(a), sa = sin(a);
    yiq.yz = vec2(yiq.y * ca - yiq.z * sa, yiq.y * sa + yiq.z * ca);
    return clamp(toRGB * yiq, 0.0, 1.0);
}
\`;

// Panels: kind 0 an alcove section, 1 the socket, 2 the darkening behind the Queen,
// 3 an alcove whose drone is a model the page draws (Locutus): its disc is live, nobody is drawn
const PANEL_VS = COMMON + \`
in vec2 a_center; in vec2 a_half; in vec2 a_corner; in float a_open; in float a_kind; in float a_seed;
out vec2 v_p; out vec2 v_half; out float v_open; out float v_kind; out float v_seed;
void main() {
    v_p = a_corner * (a_half + 20.0);
    v_half = a_half; v_open = a_open; v_kind = a_kind; v_seed = a_seed;
    gl_Position = u_time < a_open ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(toClip(a_center + v_p), 0.0, 1.0);
}\`;

const PANEL_FS = COMMON + \`
uniform float u_doorMs;
in vec2 v_p; in vec2 v_half; in float v_open; in float v_kind; in float v_seed;
out vec4 o;
float sdRound(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
    float t = u_time;
    float age = t - v_open;
    vec3 rgb = vec3(0.0);
    float a = 0.0;
    if (v_kind > 1.5 && v_kind < 2.5) {
        a = 0.62 * smoothstep(1.0, 0.15, length(v_p / v_half)) * clamp(age / 1200.0, 0.0, 1.0);
    } else if (v_kind > 0.5 && v_kind < 1.5) {
        // ── The socket: opens, flares as the spine docks, then pulses ──
        float R = v_half.x * (1.0 - exp(-age / 260.0));
        float len = length(v_p);
        float d = len - R;
        float inside = smoothstep(1.5, -1.5, d);
        float core = exp(-len * len / (R * R * 0.18 + 1.0)) * (0.7 + 0.3 * sin(t * 0.006));
        vec3 c = vec3(0.0, 0.02, 0.01) + u_glow * core + u_color * 0.6 * exp(-pow((len - R * 0.62) / 2.0, 2.0));
        rgb = c * inside; a = inside;
        float rim = min(1.0, exp(-abs(d) / 4.0) * (0.6 + 1.2 * exp(-age / 700.0)));
        rgb = rgb * (1.0 - rim) + mix(u_glow, vec3(1.0), 0.6 * exp(-age / 400.0)) * rim;
        a = max(a, rim);
    } else {
        // ── An alcove section: its doors part from the middle ──
        float x = clamp(age / u_doorMs, 0.0, 1.0);
        float e = x * x * (3.0 - 2.0 * x);
        float d = sdRound(v_p, v_half, min(12.0, min(v_half.x, v_half.y) * 0.3));
        float open = v_half.x * e;
        float inside = smoothstep(1.0, -1.0, d) * step(abs(v_p.x), open);
        if (inside > 0.0) {
            // As many alcoves side by side as fit the section
            float n = max(1.0, floor(v_half.x / (v_half.y * 0.62) + 0.5));
            float cw = 2.0 * v_half.x / n;
            float ci = floor((v_p.x + v_half.x) / cw);
            vec2 q = vec2((fract((v_p.x + v_half.x) / cw) - 0.5) * cw, v_p.y);
            // The drone fills the alcove's height, or its width between the pillars
            float s = min(cw * 0.5 / 0.55, v_half.y);
            vec2 m = q / s;                      // figure units: the drone stands from -0.6 to 0.9
            vec2 am = vec2(abs(m.x), m.y);       // the alcove is symmetric
            float u = q.x / (cw * 0.5);
            float px = 1.0 / s;
            float hsh = hash(vec2(ci, v_seed * 91.0));
            bool model = v_kind > 2.5;
            bool taken = !model;                 // every drone bay holds a drone: the count is what you see
            float pulse = 0.8 + 0.2 * sin(t * 0.0025 + hsh * 6.283);

            // The disc behind the head, and how far this pixel is from it
            vec2 dp = m - vec2(0.0, -0.6);
            float dr = length(dp);
            float lit = exp(-dr * dr * 1.7) * pulse;

            // Back wall: dark plating in bands, lit green from the disc
            vec3 c = vec3(0.012, 0.02, 0.016) + vec3(0.012, 0.018, 0.015) * step(0.5, fract(m.y * 3.0 + 0.25));
            c += u_color * 0.5 * lit;
            // Ribbed hoses either side of the drone
            float hx = am.x - 0.62;
            float cyl = sqrt(max(0.0, 1.0 - pow(hx / 0.07, 2.0)));
            vec3 hose = vec3(0.05, 0.07, 0.06) * (0.55 + 0.45 * sin(m.y * 75.0)) * (0.35 + 0.9 * cyl) + u_color * 0.12 * cyl * lit;
            c = mix(c, hose, smoothstep(0.07 + px, 0.07 - px, abs(hx)));
            // Round vents at shoulder height
            float vd = length(am - vec2(0.42, -0.26));
            vec3 vent = vec3(0.035, 0.045, 0.04) * (0.55 + 0.45 * sin(vd * 190.0)) + vec3(0.1, 0.13, 0.11) * exp(-abs(vd - 0.1) / 0.008);
            c = mix(c, vent, smoothstep(0.105 + px, 0.105 - px, vd));
            // Pillars at the alcove's sides, each with a lit slot
            vec3 pil = vec3(0.06, 0.08, 0.07) * (0.8 + 0.2 * step(0.5, fract(m.y * 2.0)));
            float slot = step(abs(abs(u) - 0.91), 0.035) * step(fract(m.y * 1.3 + 0.15), 0.72);
            pil = mix(pil, u_glow * 0.75 * pulse, slot);
            c = mix(c, pil, smoothstep(0.8, 0.83, abs(u)));

            // The disc: a dark housing round green glass, lightning from its middle to the rim
            if (dr < 0.36) {
                vec3 house = vec3(0.03, 0.035, 0.035) + vec3(0.1, 0.12, 0.11) * exp(-abs(dr - 0.335) / 0.012);
                float rr = dr / 0.26;
                float ang = atan(dp.y, dp.x);
                float tick = floor(t / 90.0);    // the arcs jump, a dozen times a second
                float bolt = 0.0;
                for (int k = 0; k < 5; k++) {
                    float fk = float(k);
                    float a0 = fk * 1.2566 + hsh * 6.283 + 0.6 * sin(t * 0.0007 + fk * 2.1);
                    float wob = (noise(vec2(rr * 5.0 + fk * 7.0, tick * 0.37 + fk)) - 0.5) * 1.5 * rr
                        + (noise(vec2(rr * 14.0 - fk * 3.0, tick * 0.61)) - 0.5) * 0.5 * rr;
                    float da = abs(mod(ang - a0 - wob + 3.14159, 6.28318) - 3.14159) * rr;
                    bolt += exp(-da * da * 900.0) + 0.25 * exp(-da * da * 60.0);
                }
                vec3 glass = u_color * (0.1 + 0.25 * (1.0 - rr));
                glass += mix(u_glow, vec3(1.0), 0.5) * bolt * (taken || model ? 1.0 : 0.3) * (0.7 + 0.3 * hash(vec2(tick, ci)));
                glass += u_glow * (exp(-rr * rr * 30.0) + 0.35 * smoothstep(0.85, 1.0, rr));
                c = mix(c, mix(house, glass, smoothstep(0.26 + px, 0.26 - px, dr)), smoothstep(0.345 + px, 0.345 - px, dr));
            }

            // The plinth the drone stands on
            float pd = length((m - vec2(0.0, 0.93)) / vec2(0.36, 0.05));
            c = mix(c, vec3(0.07, 0.09, 0.08) + u_glow * 0.25 * pulse * smoothstep(0.7, 1.0, pd), smoothstep(1.0 + px * 8.0, 1.0 - px * 8.0, pd));

            if (taken) {
                // A drone at rest: head, armoured chest and shoulders, arms at its sides, legs apart
                float bd = length(m - vec2(0.0, -0.5)) - 0.1;
                bd = min(bd, sdRound(m - vec2(0.0, -0.39), vec2(0.045, 0.05), 0.02));
                bd = min(bd, sdRound(m - vec2(0.0, -0.23), vec2(0.21, 0.12), 0.06));
                bd = min(bd, sdRound(m - vec2(0.0, -0.03), vec2(0.15, 0.13), 0.05));
                bd = min(bd, length(am - vec2(0.24, -0.3)) - 0.08);
                bd = min(bd, sdRound(am - vec2(0.275, -0.06), vec2(0.045, 0.24), 0.04));
                bd = min(bd, length(am - vec2(0.275, 0.22)) - 0.05);
                bd = min(bd, sdRound(am - vec2(0.085, 0.48), vec2(0.065, 0.36), 0.04));
                bd = min(bd, sdRound(am - vec2(0.095, 0.86), vec2(0.08, 0.035), 0.02));
                // One forearm is a tool: a heavy housing with two prongs
                float tool = min(sdRound(m - vec2(0.285, 0.1), vec2(0.065, 0.1), 0.02),
                    sdRound(vec2(abs(m.x - 0.285) - 0.035, m.y - 0.27), vec2(0.012, 0.07), 0.008));
                bd = min(bd, tool);
                // Tubes from the head down to the chest
                float tube = max(abs(length(am - vec2(0.12, -0.44)) - 0.1) - 0.014, m.y + 0.36);
                bd = min(bd, tube);
                // Armour: dark, seamed, its edges and upper parts catching the disc's light
                // black, so it stands against the lit wall
                vec3 arm = vec3(0.022, 0.028, 0.026) * (1.0 - 0.5 * step(0.88, fract(m.y * 13.0)));
                arm += vec3(0.11, 0.15, 0.13) * exp(bd / 0.016) * (0.5 + lit);
                arm += u_color * 0.12 * lit;
                arm += vec3(0.05, 0.06, 0.055) * step(abs(m.y + 0.02), 0.012) * step(am.x, 0.15);
                arm += vec3(0.07, 0.09, 0.08) * step(tool, 0.0) * step(0.6, fract(m.y * 30.0));
                arm += vec3(0.06) * smoothstep(0.02, 0.0, abs(am.x - 0.09)) * step(abs(m.y + 0.22), 0.09);
                // The face, pale, with the eyepiece over one eye
                vec2 fp = m - vec2(0.0, -0.495);
                vec3 skin = vec3(0.5, 0.58, 0.54) * (0.8 - fp.y * 3.0) + u_color * 0.25 * lit;
                arm = mix(arm, skin, smoothstep(px, -px, length(fp) - 0.082));
                vec2 ep = m - vec2(0.038, -0.515);
                arm = mix(arm, vec3(0.015, 0.02, 0.02), smoothstep(px, -px, sdRound(ep, vec2(0.036, 0.022), 0.01)));
                arm += vec3(1.0, 0.25, 0.2) * exp(-dot(ep, ep) / 0.00012) * (0.5 + 0.5 * step(0.3, fract(t * 0.0004 + hsh * 3.0)));
                c = mix(c, arm, smoothstep(px, -px, bd));
            }
            rgb = c * inside; a = inside;
        }
        float body = smoothstep(2.0, -2.0, d);
        float g = min(1.0, exp(-abs(abs(v_p.x) - open) / 3.0) * (1.0 - e) * body + exp(-abs(d) / 3.5) * 0.35 * e);
        rgb = rgb * (1.0 - g) + u_glow * g;
        a = max(a, g);
    }
    o = vec4(rgb, a);
}\`;

// Tendrils and bridges: strips tessellated on the CPU, growth and pulses here
const STRIP_VS = COMMON + \`
in vec2 a_pos; in float a_across; in float a_t; in float a_core;
in float a_start; in float a_dur; in float a_hue; in float a_seed; in float a_kind;
out float v_across; out float v_t; out float v_core; out float v_progress; out float v_age;
out float v_hue; out float v_seed; out float v_kind;
void main() {
    v_across = a_across; v_t = a_t; v_core = a_core; v_hue = a_hue; v_seed = a_seed; v_kind = a_kind;
    v_age = u_time - a_start;
    v_progress = clamp(v_age / a_dur, 0.0, 1.0);
    gl_Position = vec4(toClip(a_pos), 0.0, 1.0);
}\`;

const STRIP_FS = COMMON + \`
uniform float u_pulses;
in float v_across; in float v_t; in float v_core; in float v_progress; in float v_age;
in float v_hue; in float v_seed; in float v_kind;
out vec4 o;
void main() {
    if (v_age < 0.0) discard;
    float tip = smoothstep(v_progress, v_progress - 0.015, v_t);
    if (tip <= 0.0) discard;
    float d = abs(v_across);
    float core = 1.0 - smoothstep(v_core - 0.8, v_core + 0.8, d);
    float glowR = v_kind > 0.5 ? 5.0 : 9.0;
    float halo = exp(-pow(max(d - v_core, 0.0) / glowR, 2.0) * 2.5);
    vec3 col = hueShift(u_color, v_hue);
    vec3 glo = hueShift(u_glow, v_hue);
    vec3 c;
    float a;
    if (v_kind < 0.5) {
        // Base glows, body fades toward the tip (the classic gradient)
        float along = v_t < 0.35 ? mix(0.9, 0.85, v_t / 0.35)
                    : v_t < 0.75 ? mix(0.85, 0.4, (v_t - 0.35) / 0.4)
                    : mix(0.4, 0.0, (v_t - 0.75) / 0.25);
        c = mix(glo, col, smoothstep(0.0, 0.35, v_t));
        a = along * (core + 0.45 * halo);
        // Nano-probe pulses travelling outward
        for (int i = 0; i < 6; i++) {
            if (float(i) >= u_pulses) break;
            float fi = float(i) + 1.0;
            float speed = 0.06 + 0.08 * fract(v_seed * 13.7 * fi);
            float pt = fract(v_seed * 7.13 * fi + speed * u_time / 1000.0);
            if (pt > v_progress) continue;
            float bump = exp(-pow((v_t - pt) / 0.018, 2.0));
            c = mix(c, glo, bump);
            a += bump * (0.9 * core + 0.8 * halo);
        }
    } else {
        // Bridges flash on arrival, then hold dim
        float flash = v_age < 400.0 ? 1.0 - v_age / 400.0 : 0.0;
        c = mix(col, glo, flash);
        a = max(0.3, flash) * (core + 0.5 * halo);
    }
    a *= tip;
    o = vec4(c * a, a);
}\`;


// Cables (kind 0) and glows (kind 3). a_uv: x along 0-1, y across -1..1 (glows: both -1..1)
const LINE_VS = COMMON + \`
in vec2 a_pos; in vec2 a_uv; in float a_kind; in float a_alpha;
out vec2 v_uv; out float v_kind; out float v_alpha;
void main() {
    v_uv = a_uv; v_kind = a_kind; v_alpha = a_alpha;
    gl_Position = vec4(toClip(a_pos), 0.0, 1.0);
}\`;

const LINE_FS = COMMON + \`
in vec2 v_uv; in float v_kind; in float v_alpha;
out vec4 o;
void main() {
    vec3 c;
    float a;
    if (v_kind < 0.5) {
        a = smoothstep(1.0, 0.55, abs(v_uv.y));
        c = mix(vec3(0.01, 0.03, 0.02), u_color * 0.6, exp(-pow((v_uv.y - 0.25) / 0.3, 2.0)));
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


/** Panels: 9 floats a vertex */
function _panelData(panels) {
    const verts = new Float32Array(panels.length * 4 * 9);
    let v = 0;
    for (const p of panels) {
        for (const [cx, cy] of CORNERS) {
            verts.set([p.x, p.y, p.hw, p.hh, cx, cy, p.openAt, p.kind, p.seed], v);
            v += 9;
        }
    }
    return verts;
}

/** A static indexed mesh (the tendril strips) */
function _mesh(gl, prog, data, attrs, indices) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = attrs.reduce((n, [, size]) => n + size, 0) * 4;
    let offset = 0;
    for (const [name, size] of attrs) {
        const loc = gl.getAttribLocation(prog, name);
        if (loc >= 0) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset); }
        offset += size * 4;
    }
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: indices.length, buf, ib };
}

function _bz(t, p0, p1, p2, p3) {
    const q = 1 - t;
    return q * q * q * p0 + 3 * q * q * t * p1 + 3 * q * t * t * p2 + t * t * t * p3;
}

/** Tendril and bridge curves as strips, 10 floats a vertex */
function _stripData(curves) {
    const STEPS = 32;
    const verts = new Float32Array(curves.length * (STEPS + 1) * 2 * 10);
    const idx = new Uint32Array(curves.length * STEPS * 6);
    let v = 0, k = 0, base = 0;
    for (const c of curves) {
        const p = c.p;
        const glow = c.kind === 1 ? 5 : 9;
        for (let s = 0; s <= STEPS; s++) {
            const t = s / STEPS;
            const x = _bz(t, p[0], p[2], p[4], p[6]), y = _bz(t, p[1], p[3], p[5], p[7]);
            const t0 = Math.max(0, t - 0.01), t1 = Math.min(1, t + 0.01);
            let dx = _bz(t1, p[0], p[2], p[4], p[6]) - _bz(t0, p[0], p[2], p[4], p[6]);
            let dy = _bz(t1, p[1], p[3], p[5], p[7]) - _bz(t0, p[1], p[3], p[5], p[7]);
            const len = Math.hypot(dx, dy) || 1;
            dx /= len; dy /= len;
            const core = c.kind === 1 ? c.width / 2 : Math.max(0.3, (c.width / 2) * Math.pow(1 - t, 0.6));
            const half = core + glow * 1.6;
            for (const side of [-1, 1]) {
                verts.set([x - dy * half * side, y + dx * half * side, half * side, t, core,
                    c.start, c.dur, c.hue, c.seed, c.kind], v);
                v += 10;
            }
            if (s < STEPS) {
                const a = base + s * 2;
                idx.set([a, a + 1, a + 2, a + 2, a + 1, a + 3], k);
                k += 6;
            }
        }
        base += (STEPS + 1) * 2;
    }
    return { verts, idx };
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

    const panel = _compile(gl, PANEL_VS, PANEL_FS);
    const strip = _compile(gl, STRIP_VS, STRIP_FS);
    const line = _compile(gl, LINE_VS, LINE_FS);

    // The layout's meshes, built again when the screen changes (a 'layout' message)
    let { queen, socket, arriveAt, dockAt } = layout;
    let unit = queen.unit;
    /** @type {any} */
    let panelMesh = null;
    /** @type {any} */
    let stripMesh = null;
    const drop = (m) => { if (m) { gl.deleteVertexArray(m.vao); if (m.buf) gl.deleteBuffer(m.buf); if (m.ib) gl.deleteBuffer(m.ib); } };
    const build = () => {
        ({ queen, socket, arriveAt, dockAt } = layout);
        unit = queen.unit;
        const panels = [
            { x: queen.x, y: queen.y + unit * 0.2, hw: unit * 3.4, hh: unit * 3.6, openAt: Math.max(0, arriveAt - 500), kind: 2, seed: 0 },
            ...layout.alcoves,
            { x: socket.x, y: socket.y, hw: socket.r, hh: socket.r, openAt: dockAt - 450, kind: 1, seed: 0 },
        ];
        drop(panelMesh); drop(stripMesh);
        panelMesh = _quads(gl, panel, _panelData(panels), [['a_center', 2], ['a_half', 2], ['a_corner', 2], ['a_open', 1], ['a_kind', 1], ['a_seed', 1]]);
        const sd = _stripData(layout.curves);
        stripMesh = _mesh(gl, strip, sd.verts, [['a_pos', 2], ['a_across', 1], ['a_t', 1], ['a_core', 1],
            ['a_start', 1], ['a_dur', 1], ['a_hue', 1], ['a_seed', 1], ['a_kind', 1]], sd.idx);
    };
    build();
    _setLayout = (next) => { layout = next; build(); if (_reduced) _redraw(); };
    const LINE_QUADS = 16;
    const lineMesh = _quads(gl, line, LINE_QUADS, [['a_pos', 2], ['a_uv', 2], ['a_kind', 1], ['a_alpha', 1]]);
    const lineData = new Float32Array(LINE_QUADS * 4 * 6);

    const uniforms = (prog, names) => Object.fromEntries(names.map(n => [n, gl.getUniformLocation(prog, n)]));
    const common = ['u_res', 'u_time', 'u_color', 'u_glow'];
    const uPanel = uniforms(panel, [...common, 'u_doorMs']);
    const uStrip = uniforms(strip, [...common, 'u_pulses']);
    const uLine = uniforms(line, common);

    const { descendMs, doorMs } = options;
    const startT = performance.now();
    let frames = 0, statsAt = startT;
    let readySent = false;

    const setCommon = (u, w, h, time) => {
        gl.uniform2f(u.u_res, w, h);
        gl.uniform1f(u.u_time, time);
        gl.uniform3fv(u.u_color, colors.color);
        gl.uniform3fv(u.u_glow, colors.glow);
    };

    let lq = 0;
    const seg = (ax, ay, bx, by, w, alpha) => {
        if (lq >= LINE_QUADS) return;
        let dx = bx - ax, dy = by - ay;
        const len = Math.hypot(dx, dy);
        if (len < 0.5) return;
        dx /= len; dy /= len;
        lineData.set([
            ax + dy * w, ay - dx * w, 0, -1, 0, alpha,
            ax - dy * w, ay + dx * w, 0, 1, 0, alpha,
            bx + dy * w, by - dx * w, 1, -1, 0, alpha,
            bx - dy * w, by + dx * w, 1, 1, 0, alpha,
        ], lq * 24);
        lq++;
    };
    const glow = (x, y, radius, alpha) => {
        if (lq >= LINE_QUADS || alpha <= 0) return;
        lineData.set([
            x - radius, y - radius, -1, -1, 3, alpha,
            x + radius, y - radius, 1, -1, 3, alpha,
            x - radius, y + radius, -1, 1, 3, alpha,
            x + radius, y + radius, 1, 1, 3, alpha,
        ], lq * 24);
        lq++;
    };
    const buildLines = (time) => {
        lq = 0;
        if (time < arriveAt) return 0;
        // Where the Queen is on her way down: borg-model-layer.js, stage.descend
        const a = Math.min(1, (time - arriveAt) / descendMs);
        const e = 1 - Math.pow(1 - a, 3);
        const qy = queen.y - (1 - e) * (queen.y + 2 * unit);
        for (const c of layout.cables) {
            const sway = Math.sin(time * 0.0007 + c.seed * 6.283) * unit * 0.05;
            seg(c.x, -10, queen.x + c.dx + sway, qy - unit * 1.05, 3.2, 1);
        }
        const dock = (time - dockAt) / 700;
        if (dock >= -0.3 && dock < 1) glow(socket.x, socket.y, socket.r * (2 + 3 * Math.max(0, dock)), dock < 0 ? 1 + dock / 0.3 : (1 - dock) * (1 - dock));
        return lq;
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

        gl.useProgram(panel);
        setCommon(uPanel, w, h, time);
        gl.uniform1f(uPanel.u_doorMs, doorMs);
        gl.bindVertexArray(panelMesh.vao);
        gl.drawElements(gl.TRIANGLES, panelMesh.quads * 6, gl.UNSIGNED_INT, 0);

        if (stripMesh.count) {
            gl.useProgram(strip);
            setCommon(uStrip, w, h, time);
            gl.uniform1f(uStrip.u_pulses, 3);
            gl.bindVertexArray(stripMesh.vao);
            gl.drawElements(gl.TRIANGLES, stripMesh.count, gl.UNSIGNED_INT, 0);
        }
        const n = buildLines(time);
        if (n) {
            gl.useProgram(line);
            setCommon(uLine, w, h, time);
            gl.bindVertexArray(lineMesh.vao);
            gl.bindBuffer(gl.ARRAY_BUFFER, lineMesh.buf);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, lineData, 0, n * 24);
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
`,nn=3400,q=3500,Y=900,en=12,B=Object.freeze({at:[.5,.4],unit:.2}),tn=.4;function an(o){const l=Number(o);return o==null||!Number.isFinite(l)?tn:Math.min(.8,Math.max(0,l))}b(an,"queenDockDepth");function on(o){return 1.28-o*.9}b(on,"queenSocketOffset");function k(o,l,h,r,a){const s=1-o;return s*s*s*l+3*s*s*o*h+3*s*o*o*r+o*o*o*a}b(k,"bz");function j(o,l,h,r,a,s){return[o,l,o+Math.cos(h+a)*r*.4,l+Math.sin(h+a)*r*.4,o+Math.cos(h-s)*r*.7,l+Math.sin(h-s)*r*.7,o+Math.cos(h)*r,l+Math.sin(h)*r]}b(j,"curveFrom");function sn(o,l,h){let r={rows:1,cols:Math.max(1,l),bw:1/0};if(l<1)return r;r.bw=0;for(let a=1;a<=l;a++){const s=Math.ceil(l/a);if(a>1&&Math.ceil(l/(a-1))===s)continue;const d=Math.min((o.w-h*(s-1))/s,(o.h-h*(a-1))/a/2);d>r.bw&&(r={rows:a,cols:s,bw:d})}return r.bw=Math.max(0,r.bw),r}b(sn,"fitBays");function cn(o,l,h,r={}){const a=Z(r.seed),s=Math.max(1,o),d=Math.max(1,l),P=b((n,e,c,_)=>{const u=Math.round(Number(n));return Number.isFinite(u)?Math.min(c,Math.max(e,u)):_},"int"),D=P(r.alcoveCount,0,en,8),U=P(r.tendrilCount,0,24,12),p=Math.min(s,d)*B.unit,w={x:s*B.at[0],y:d*B.at[1],unit:p},E={x:w.x,y:Math.min(d-p*.4,w.y+p*on(an(r.dockDepth))),r:p*.3},O=600,A=O+nn,N=[],H=Math.hypot(s,d)*.5;for(let n=0;n<U;n++){const e=n/U*Math.PI*2+(a()-.5)*.5,c=H*(.45+a()*.55),_=(a()-.5)*24,u=4+a()*6,t=j(E.x,E.y,e,c,.65,.45),x=A+150+a()*400;N.push({p:t,start:x,dur:q,width:u,hue:_,seed:a(),kind:0});const m=.6,y=.01,L=k(m,t[0],t[2],t[4],t[6]),C=k(m,t[1],t[3],t[5],t[7]),F=Math.atan2(k(m+y,t[1],t[3],t[5],t[7])-k(m-y,t[1],t[3],t[5],t[7]),k(m+y,t[0],t[2],t[4],t[6])-k(m-y,t[0],t[2],t[4],t[6]));for(let R=0;R<2;R++){const X=j(L,C,F+(a()-.5)*1.6,c*(.2+a()*.2),.55,.35);N.push({p:X,start:x+q/2,dur:q/2,width:u*.45,hue:_+(a()-.5)*10,seed:a(),kind:0})}}const i=Math.max(8,Math.min(s,d)*.014),S=s/2-p*1.45-i*2,z=S<p*1.6;let f,v=null;if(z){const n=Math.min(d-i-80,E.y+p*.7),e={x:i,y:n,w:s-i*2,h:d-i-n};if(r.locutus!==false){const c=Math.min(e.h*.5,e.w*.34);v={x:e.x+e.w-c,y:e.y,w:c,h:e.h},f=[{...e,w:e.w-c-i}]}else f=[e]}else{const n={x:i,y:i,w:S,h:d-i*2},e={x:s-i-S,y:i,w:S,h:d-i*2};r.locutus!==false?(f=[n],v=e):f=[n,e]}v&&v.w<40&&(f=z?[{x:i,y:f[0].y,w:s-i*2,h:f[0].h}]:[...f,v],v=null);const Q=f.map((n,e)=>Math.floor(D/f.length)+(e<D%f.length?1:0)),V=f.map((n,e)=>sn(n,Q[e],i)),M=Math.min(...V.map(n=>n.bw)),T=M*2,I=[];f.forEach((n,e)=>{const c=Q[e];if(!c)return;const{rows:_,cols:u}=V[e],t=_*T+(_-1)*i;for(let x=0;x<c;x++){const m=Math.floor(x/u),y=Math.min(u,c-m*u),L=x-m*u,C=y*M+(y-1)*i,F=n.x+(n.w-C)/2+M/2+L*(M+i),R=n.y+(n.h-t)/2+T/2+m*(T+i);I.push({x:F,y:R,hw:M/2,hh:T/2,d:Math.hypot(F-w.x,(R-w.y)*.5)+e})}}),I.sort((n,e)=>n.d-e.d);const g=I.map((n,e)=>({x:n.x,y:n.y,hw:n.hw,hh:n.hh,openAt:A+1400+e*480+a()*200,seed:a(),kind:0}));let W=null;if(v){const n=v,e=Math.min(n.h,n.w*2.1),c=Math.min(n.w,e*.5),_={x:n.x+n.w/2,y:n.y+n.h/2,hw:c/2,hh:e/2},u=Math.min(c/2/.55,e/2),t=(g.length?g[g.length-1].openAt:A+1400)+900;g.push({..._,openAt:t,seed:a(),kind:3}),W={x:_.x,y:_.y+.15*u,height:1.5*u,at:t+Y*.45}}const G=[];for(let n=0;n<6;n++){const e=(n+.5)/6-.5;G.push({x:w.x+e*p*5+(a()-.5)*p*.6,dx:e*p*1.1,seed:a()})}const K=g.length?g[g.length-1].openAt+Y:A;return{width:s,height:d,queen:w,arriveAt:O,dockAt:A,socket:E,curves:N,alcoves:g,locutus:W,cables:G,settledAt:Math.max(K,A+600+q)+800}}b(cn,"buildBorgQueenLayout");const dn=$;export{nn as QUEEN_DESCEND_MS,Y as QUEEN_DOOR_MS,B as QUEEN_STAGE,cn as buildBorgQueenLayout,an as queenDockDepth,on as queenSocketOffset,dn as queenWorkerSource};
//# sourceMappingURL=borg-queen-sources-ZUQRKM2w.js.map
