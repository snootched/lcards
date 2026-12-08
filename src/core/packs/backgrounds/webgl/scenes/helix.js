/**
 * `helix` scene (lazy chunk): DNA displays in the flat LCARS manner, in
 * five styles drawn with flat-kit (shapes and text laid out each frame).
 *
 * - `ribbon`: two flat strands crossing; each lens between two crossings holds
 *   solid bars from both strands and a number. Optional mirrored second helix
 *   (a comparison) and side scales.
 * - `chain`: upright ovals in a row (each lens seen end on), striped, with
 *   base-pair letters or a number across the middle; one oval highlighted.
 * - `lens`: one large lens with a big number (the value) and a bar from each
 *   strand, between brackets with segmented columns; small lenses either side.
 * - `nodes`: thin strands with round nodes and thin rungs (ball and stick),
 *   with a match ring; optional mirrored second helix joined by a stem.
 * - `pairs`: base pairs as flat block columns turning about the axis, a letter
 *   over and under each, between two rails.
 *
 * `value` (0 to 1) drives each style's measure (bar lengths, the highlighted
 * oval or pair, the big number, node size); `busy` scrolls or turns faster.
 * `orientation` (auto, horizontal, vertical): auto runs it vertically in a card
 * clearly taller than wide.
 *
 * @module core/packs/backgrounds/webgl/scenes/helix
 */
import { Scene, OrthographicCamera } from 'three';
import { rgba } from './scene-helpers.js';
import { createFlatKit, hash } from './flat-kit.js';

const TAU = Math.PI * 2;
const BASES = 'ACGT';
/** @type {Record<string, string>} */
const PAIR = { A: 'T', T: 'A', C: 'G', G: 'C' };
const STYLES = ['ribbon', 'chain', 'lens', 'nodes', 'pairs'];

/** @typedef {[number, number, number, number]} RGBA */

/**
 * @param {RGBA} c @param {number} a
 * @returns {RGBA}
 */
const fade = (c, a) => [c[0], c[1], c[2], c[3] * a];

/**
 * @param {{ params: Record<string, any>, colors: Record<string, Array<{ r: number, g: number, b: number, a: number }>> }} opts
 */
export function createScene({ params, colors }) {
  const kit = createFlatKit();
  const scene = new Scene();
  scene.add(kit.group);
  const camera = new OrthographicCamera(0, 1, 0, 1, -1, 1);

  const p = {
    style: 'ribbon',
    value: 0.5,
    busy: 0,
    scroll_speed: 0.25,
    amplitude: 0.36,
    wavelength: 1.6,
    thickness: 1,
    alt_share: 0.3,
    mirror: false,
    scales: true,
    labels: 'auto',
    orientation: 'auto',
    number: /** @type {number|null} */ (null),
    seed: 1,
  };
  /** @type {{ strands: RGBA, accents: RGBA[], text: RGBA, alt: RGBA, frame: RGBA, mirror: RGBA, dark: RGBA }} */
  const col = {
    strands: [0.6, 0.8, 1, 1], accents: [[1, 0.6, 0.2, 1]], text: [0.9, 0.9, 0.95, 1],
    alt: [0.9, 0.4, 0.2, 1], frame: [0.6, 0.62, 0.7, 1], mirror: [0.9, 0.9, 0.95, 1], dark: [0, 0, 0, 1],
  };

  let w = 1, h = 1;
  let lastT = 0;
  /** scroll in lenses (ribbon, chain, nodes) or turns (pairs) */
  let travel = 0;
  let clock = 0;

  /** @param {string} key @param {any} v */
  function setParam(key, v) {
    const n = Number(v);
    switch (key) {
      case 'style': if (STYLES.includes(v)) p.style = v; break;
      case 'value': if (Number.isFinite(n)) p.value = Math.max(0, Math.min(1, n)); break;
      case 'busy': p.busy = v === true || n > 0 ? 1 : 0; break;
      case 'mirror': p.mirror = v === true; break;
      case 'scales': p.scales = v !== false; break;
      case 'orientation': p.orientation = ['horizontal', 'vertical'].includes(v) ? v : 'auto'; break;
      case 'labels': p.labels = ['letters', 'numbers', 'none', 'auto'].includes(v) ? v : 'auto'; break;
      case 'number': p.number = v === null || v === undefined || v === '' || !Number.isFinite(n) ? null : n; break;
      default: if (key in p && Number.isFinite(n)) /** @type {any} */ (p)[key] = n;
    }
  }
  for (const [k, v] of Object.entries(params)) setParam(k, v);

  /** @param {Record<string, Array<{ r: number, g: number, b: number, a: number }>>} cols */
  function setColors(cols) {
    col.strands = rgba(cols.strands?.[0], col.strands);
    col.accents = (cols.accents?.length ? cols.accents : [undefined]).map((c) => rgba(c, [1, 0.6, 0.2, 1]));
    col.text = rgba(cols.text?.[0], col.text);
    col.alt = rgba(cols.alt?.[0], col.alt);
    col.frame = rgba(cols.frame?.[0], col.frame);
    col.mirror = rgba(cols.mirror?.[0], col.mirror);
  }
  setColors(colors);

  const seeded = (/** @type {number} */ n) => hash(n + p.seed * 1013);
  const accent = (/** @type {number} */ n) => col.accents[Math.floor(seeded(n) * col.accents.length) % col.accents.length];
  const baseColor = (/** @type {string} */ b) => col.accents[BASES.indexOf(b) % col.accents.length];

  // ---------------------------------------------------------------- shared helix

  /**
   * One helix in a band: strands crossing about `mid`, lenses of `half` px.
   * @param {number} mid @param {number} amp @param {number} lam @param {number} off - px
   */
  function helix(mid, amp, lam, off) {
    const half = lam / 2;
    const y1 = (/** @type {number} */ x) => mid + amp * Math.sin((TAU * (x + off)) / lam);
    return {
      half, y1, y2: (/** @type {number} */ x) => 2 * mid - y1(x),
      /**
       * Lenses that touch [x0, x1]
       * @param {number} x0 @param {number} x1
       */
      lenses(x0, x1) {
        const out = [];
        for (let m = Math.floor((x0 + off) / half) - 1; ; m++) {
          const xa = m * half - off;
          if (xa > x1) break;
          if (xa + half >= x0) out.push({ id: m, xa, xb: xa + half, cx: xa + half / 2 });
        }
        return out;
      },
    };
  }

  /**
   * The two strands between x0 and x1.
   * @param {ReturnType<typeof helix>} hx @param {number} x0 @param {number} x1 @param {number} sw @param {RGBA} c
   */
  function strands(hx, x0, x1, sw, c) {
    const steps = Math.max(8, Math.round((x1 - x0) / 4));
    kit.curve((t) => [x0 + (x1 - x0) * t, hx.y1(x0 + (x1 - x0) * t)], steps, sw, c);
    kit.curve((t) => [x0 + (x1 - x0) * t, hx.y2(x0 + (x1 - x0) * t)], steps, sw, c);
  }

  /**
   * A scale bracket down one side: a rail, ticks and numbers.
   * @param {number} x - the rail @param {number} top @param {number} bottom
   * @param {number} dir - 1: labels to the left, -1: to the right @param {number} from @param {number} to
   */
  function scale(x, top, bottom, dir, from, to) {
    const n = 5, fs = Math.max(8, Math.min(13, (bottom - top) / 9));
    kit.rect(x - 1.5, top, 3, bottom - top, col.frame);
    kit.rect(dir > 0 ? x - 1.5 : x - 8.5, top, 10, 3, col.frame);
    kit.rect(dir > 0 ? x - 1.5 : x - 8.5, bottom - 3, 10, 3, col.frame);
    for (let i = 0; i <= n; i++) {
      const y = top + ((bottom - top) * i) / n;
      kit.rect(dir > 0 ? x - 7 : x + 1.5, y - 0.75, 5.5, 1.5, col.frame);
      const v = Math.round(from + ((to - from) * i) / n);
      kit.text(String(v).padStart(3, '0'), dir > 0 ? x - 10 : x + 10, y + fs * 0.35, fs, col.frame, dir > 0 ? 'right' : 'left');
    }
    // a few blocks on the rail
    for (let i = 0; i < 3; i++) {
      const y = top + (bottom - top) * (0.15 + 0.3 * i + 0.08 * seeded(i * 5 + (dir > 0 ? 1 : 2)));
      kit.rect(dir > 0 ? x + 3 : x - 9, y, 6, (bottom - top) * 0.08, i === 1 ? col.alt : col.strands);
    }
  }

  // ---------------------------------------------------------------- styles

  /** @param {number} L @param {number} T */
  function ribbon(L, T) {
    const side = p.scales ? Math.min(56, L * 0.1) : 0;
    const x0 = side, x1 = L - side;
    const bands = p.mirror ? [[T * 0.27, T * 0.5], [T * 0.73, T * 0.5]] : [[T / 2, T]];
    bands.forEach(([mid, band], b) => {
      const amp = band * p.amplitude, lam = Math.max(40, band * p.wavelength * 0.85);
      const hx = helix(mid, amp, lam, travel * (lam / 2));
      const sw = Math.max(2.5, band * 0.035) * p.thickness;
      const strandCol = b === 1 ? col.mirror : col.strands;
      for (const lens of hx.lenses(x0, x1)) {
        const id = lens.id * 7 + b * 1009;
        // bars hanging from one strand, rising from the other
        const bars = 5 + Math.floor(seeded(id) * 5);
        for (let j = 0; j < bars; j++) {
          const bx = lens.xa + hx.half * (0.14 + 0.72 * seeded(id * 13 + j));
          if (bx < x0 + 2 || bx > x1 - 2) continue;
          const bw = Math.max(2, hx.half * (0.025 + 0.06 * seeded(id * 17 + j)));
          const top = Math.min(hx.y1(bx), hx.y2(bx)), bottom = Math.max(hx.y1(bx), hx.y2(bx));
          const gap = bottom - top - sw;
          if (gap < 6) continue;
          const len = gap * (0.15 + 0.3 * seeded(id * 19 + j)) * (0.45 + 0.55 * p.value);
          const fromTop = seeded(id * 23 + j) > 0.5;
          kit.rect(bx - bw / 2, fromTop ? top + sw / 2 : bottom - sw / 2 - len, bw, len, accent(id * 29 + j));
        }
        // the lens number
        const fs = Math.min(band * 0.16, hx.half * 0.3);
        const open = Math.abs(hx.y1(lens.cx) - hx.y2(lens.cx));
        if (lens.cx > x0 + fs && lens.cx < x1 - fs && open > fs * 1.7 && p.labels !== 'none') {
          const digits = 1 + Math.floor(seeded(id * 31) * 4);
          const num = Math.floor(seeded(id * 37) * 10 ** digits);
          kit.rect(lens.cx - fs * 0.25 * digits - 2, mid - fs * 0.5, fs * 0.5 * digits + 4, fs, col.dark);
          kit.text(String(num), lens.cx, mid + fs * 0.36, fs, col.text, 'center');
        }
      }
      strands(hx, x0, x1, sw, strandCol);
    });
    if (p.scales) {
      scale(side - 8, T * 0.08, T * 0.92, 1, 0, 100);
      scale(L - side + 8, T * 0.08, T * 0.92, -1, 500, 0);
    }
  }

  /** @param {number} L @param {number} T */
  function chain(L, T) {
    const ry = T * 0.42 * (0.6 + 0.4 * Math.min(1, p.amplitude / 0.36));
    const half = Math.max(24, ry * 1.2 * (p.wavelength / 1.6));
    const rx = half * 0.49, cy = T / 2;
    const off = travel * half;
    const sw = Math.max(2, T * 0.018) * p.thickness;
    const labels = p.labels === 'auto' ? 'letters' : p.labels;
    const pick = L * p.value;
    for (let m = Math.floor(off / half) - 1; m * half - off < L + half; m++) {
      const cx = m * half - off + half / 2;
      if (cx < -half || cx > L + half) continue;
      const id = m * 11;
      const isPick = Math.abs(cx - pick) < half / 2;
      const ring = isPick ? col.text : seeded(id + 5) < p.alt_share ? col.alt : col.strands;
      // stripes
      const n = 7 + Math.floor(seeded(id) * 5);
      for (let j = 0; j < n; j++) {
        const u = -0.86 + 1.72 * seeded(id * 13 + j);
        const chord = ry * Math.sqrt(Math.max(0, 1 - u * u)) * 0.9;
        const sx = cx + u * rx, swd = Math.max(1.5, rx * (0.03 + 0.08 * seeded(id * 17 + j)));
        const a = 0.55 + 0.45 * seeded(id * 23 + j);
        if (seeded(id * 19 + j) < 0.4) {
          kit.rect(sx - swd / 2, cy - chord, swd, chord * (0.55 + 0.4 * seeded(id * 29 + j)), fade(ring, a));
          kit.rect(sx - swd / 2, cy + chord * (0.1 + 0.3 * seeded(id * 31 + j)), swd, chord * 0.6, fade(ring, a));
        } else kit.rect(sx - swd / 2, cy - chord, swd, chord * 2, fade(ring, a));
      }
      // the outline
      kit.curve((t) => [cx + rx * Math.cos(t * TAU), cy + ry * Math.sin(t * TAU)], 48, sw, ring);
      // across the middle: base pairs or a number, on a black band
      if (labels !== 'none') {
        const fs = Math.min(rx * 0.42, T * 0.13);
        if (labels === 'letters') {
          let top = '';
          for (let j = 0; j < 4; j++) top += BASES[Math.floor(seeded(id * 41 + j) * 4)];
          const bottom = [...top].map((c) => PAIR[c]).join('');
          kit.rect(cx - rx * 0.88, cy - fs * 1.05, rx * 1.76, fs * 2.25, col.dark);
          for (const [str, y] of /** @type {[string, number][]} */ ([[top, cy - fs * 0.08], [bottom, cy + fs * 1.0]])) {
            let x = cx - fs * 0.9;
            for (const ch of str) x += kit.text(ch, x, y, fs, baseColor(ch));
          }
        } else {
          const num = String(Math.floor(seeded(id * 43) * 9e6)).padStart(6, '0');
          const nfs = Math.min(fs, (rx * 1.7) / (num.length * 0.52));
          kit.rect(cx - rx * 0.9, cy - nfs * 0.6, rx * 1.8, nfs * 1.2, col.dark);
          kit.text(num, cx, cy + nfs * 0.36, nfs, col.text, 'center');
        }
      }
    }
  }

  /** @param {number} L @param {number} T */
  function lens(L, T) {
    const cx = L / 2, mid = T / 2;
    const lh = T * 0.78 * (0.6 + 0.4 * Math.min(1, p.amplitude / 0.36));
    const lw = Math.min(L * 0.22, lh * 0.75);
    const sw = Math.max(3, T * 0.022) * p.thickness;
    // the big lens: two arcs meeting at points, running on a little past them
    const arc = (/** @type {number} */ sign) => kit.curve((t) => {
      const x = cx - lw * 1.18 + lw * 2.36 * t;
      const u = (x - (cx - lw)) / (2 * lw);
      return [x, mid + sign * (lh / 2) * Math.sin(Math.PI * u)];
    }, 64, sw, col.strands);
    // bars: the top one small, the bottom one follows the value
    const topLen = lh * (0.12 + 0.1 * Math.sin(clock * 0.0007));
    kit.rect(cx + lw * 0.04, mid - lh / 2 + sw / 2, lw * 0.11, topLen, accent(3));
    const botLen = lh * (0.08 + 0.32 * p.value);
    kit.rect(cx - lw * 0.13, mid + lh / 2 - sw / 2 - botLen, lw * 0.24, botLen, accent(7));
    arc(-1);
    arc(1);
    const num = p.number ?? Math.round(p.value * 100);
    const fs = lh * 0.42;
    kit.text(String(num), cx, mid + fs * 0.36, fs, col.strands, 'center');

    // brackets with segmented columns
    const bx = lw * 1.32, bh = T * 0.94, bw = Math.max(6, T * 0.05), top = mid - bh / 2;
    for (const dir of [-1, 1]) {
      const x = cx + dir * bx;
      const outer = dir < 0 ? x - bw : x;
      kit.rect(outer, top, bw, bh, col.strands);
      kit.rect(dir < 0 ? outer : x - bw * 2.2, top, bw * 3.2, bw, col.strands);
      kit.rect(dir < 0 ? outer : x - bw * 2.2, top + bh - bw, bw * 3.2, bw, col.strands);
      const segs = 6, sx = dir < 0 ? x + bw * 0.35 : x - bw * 1.35, sh = (bh - bw * 2.6) / segs;
      for (let i = 0; i < segs; i++) {
        const lit = seeded(i * 7 + (dir < 0 ? 1 : 2) + Math.floor(clock / (p.busy ? 400 : 2200)) * 3);
        kit.rect(sx, top + bw * 1.3 + i * sh + 1, bw, sh - 2, lit > 0.75 ? col.text : lit > 0.4 ? col.strands : accent(i));
      }
    }
    // small lenses either side: two rows, their numbers ticking over
    const room = cx - bx - bw * 1.5;
    if (room > T * 0.25) {
      const half = Math.min(room * 0.62, T * 0.42);
      for (const dir of [-1, 1]) {
        for (const row of [0, 1]) {
          const my = mid + (row ? 1 : -1) * T * 0.24;
          const amp = T * 0.17;
          const edge = cx + dir * (bx + bw * 1.5);
          for (let k = 0; k < 3; k++) {
            const xa = dir > 0 ? edge + k * half : edge - (k + 1) * half;
            if (xa > L || xa + half < 0) continue;
            const id = (dir > 0 ? 100 : 200) + row * 10 + k;
            const lensArc = (/** @type {number} */ sign) => kit.curve((t) => {
              const x = xa + half * t;
              return [x, my + sign * amp * Math.sin(Math.PI * t)];
            }, 24, sw * 0.8, col.strands);
            const lx = xa + half * (0.3 + 0.4 * seeded(id));
            kit.rect(lx, my - amp + sw / 2, half * 0.07, amp * 0.5 * seeded(id + 1), accent(id));
            kit.rect(xa + half * 0.55, my + amp * (0.4 - 0.2 * seeded(id + 2)), half * 0.1, amp * 0.55, accent(id + 5));
            lensArc(-1);
            lensArc(1);
            const tick = Math.floor(clock / (p.busy ? 350 : 1800) + seeded(id + 9) * 7);
            kit.text(String(Math.floor(seeded(id * 3 + tick) * 99)), xa + half / 2, my + amp * 0.36, amp * 0.85, col.strands, 'center');
          }
        }
      }
    }
  }

  /** @param {number} L @param {number} T */
  function nodes(L, T) {
    const bands = p.mirror ? [[T * 0.27, T * 0.46], [T * 0.73, T * 0.46]] : [[T / 2, T]];
    const pick = L * p.value;
    bands.forEach(([mid, band], b) => {
      const amp = band * p.amplitude, lam = Math.max(40, band * p.wavelength * 1.9);
      const hx = helix(mid, amp, lam, travel * (lam / 2));
      const step = hx.half / 4;
      const sw = Math.max(1.5, band * 0.014) * p.thickness;
      const off = travel * hx.half;
      const r = Math.max(2.5, band * 0.035) * (0.7 + 0.6 * p.value);
      // rungs first, then strands, then nodes on top
      /** @type {{ x: number, id: number }[]} */
      const xs = [];
      for (let m = Math.floor(off / step) - 1; m * step - off < L + step; m++) xs.push({ x: m * step - off, id: m * 3 + b * 997 });
      for (const { x } of xs) kit.line(x, hx.y1(x), x, hx.y2(x), Math.max(1, sw * 0.7), fade(col.frame, 0.7));
      strands(hx, 0, L, sw, b === 1 ? col.mirror : col.strands);
      for (const { x, id } of xs) {
        [hx.y1(x), hx.y2(x)].forEach((y, side) => {
          kit.disc(x, y, r + 1.2, col.dark);
          kit.disc(x, y, r, accent(id + side + 1));
        });
      }
      // the match ring
      kit.ring(pick, mid, band * 0.2, Math.max(2, sw * 1.3), col.text);
    });
    if (p.mirror) {
      kit.rect(pick - 3, T * 0.27 + T * 0.092, 6, T * 0.46 - T * 0.184, col.text);
      kit.rect(pick - 8, T * 0.5 - 8, 16, 16, col.text);
    }
  }

  /** @param {number} L @param {number} T */
  function pairs(L, T) {
    const railTop = T * 0.2, railBottom = T * 0.8, mid = T / 2;
    const fs = Math.min(T * 0.13, 30);
    const count = Math.max(4, Math.round(L / Math.max(22, (T * 0.24) * (p.wavelength / 1.6))));
    const spacing = L / count;
    const halfLen = (railBottom - railTop) * 0.47 * Math.min(1.06, p.amplitude / 0.36);
    const pick = Math.min(count - 1, Math.floor(p.value * count));
    for (const y of [railTop, railBottom]) kit.rect(0, y - 1.5, L, 3, col.frame);
    for (let k = 0; k < count; k++) {
      const x = spacing * (k + 0.5);
      const id = k * 13;
      const base = BASES[Math.floor(seeded(id) * 4)];
      const theta = travel * TAU + k * (TAU / 10);
      const c = Math.cos(theta), s = Math.sin(theta);
      const front = s > 0;
      // seen turning about the axis: each column keeps most of its height and
      // narrows edge on; the far side is dimmer
      const width = spacing * 0.62 * (0.15 + 0.85 * Math.abs(s));
      const len = halfLen * (0.82 + 0.18 * Math.abs(c));
      const flip = c < 0;
      const yA = flip ? mid + len : mid - len, yB = flip ? mid - len : mid + len;
      const isPick = k === pick;
      const alpha = front ? 1 : 0.6;
      const topCol = isPick ? col.text : baseColor(base);
      const botCol = isPick ? col.text : baseColor(PAIR[base]);
      // the column in blocks: each half three pieces of different widths
      [[yA, mid, topCol], [mid, yB, botCol]].forEach(([from, to, c2], half) => {
        for (let i = 0; i < 3; i++) {
          const y0 = /** @type {number} */ (from) + ((/** @type {number} */ (to) - /** @type {number} */ (from)) * i) / 3;
          const y1 = /** @type {number} */ (from) + ((/** @type {number} */ (to) - /** @type {number} */ (from)) * (i + 1)) / 3;
          const pw = width * (0.55 + 0.45 * seeded(id * 7 + i + half * 5));
          kit.rect(x - pw / 2, Math.min(y0, y1) + 1, pw, Math.abs(y1 - y0) - 2, fade(/** @type {RGBA} */ (c2), alpha));
        }
      });
      // side strips, as the strands seen edge on
      kit.rect(x - width / 2 - 2, Math.min(yA, yB), 1.5, Math.abs(yB - yA), fade(col.strands, alpha));
      kit.rect(x + width / 2 + 0.5, Math.min(yA, yB), 1.5, Math.abs(yB - yA), fade(col.strands, alpha));
      // ticks and letters
      kit.rect(x - 1.5, railTop - 7, 3, 7, col.frame);
      kit.rect(x - 1.5, railBottom, 3, 7, col.frame);
      kit.text(base, x, railTop - 10, fs, isPick ? col.text : col.frame, 'center');
      kit.text(PAIR[base], x, railBottom + 10 + fs * 0.75, fs, isPick ? col.text : col.frame, 'center');
    }
  }

  /** @type {Record<string, (L: number, T: number) => void>} */
  const DRAW = { ribbon, chain, lens, nodes, pairs };

  return {
    scene,
    camera,
    /** @param {number} t - effect time, ms */
    seek(t) {
      const dt = Math.max(0, Math.min(250, t - lastT));
      lastT = t;
      clock += dt;
      travel += (dt / 1000) * p.scroll_speed * (p.busy ? 3 : 1);
      // auto: a card clearly taller than wide runs it vertically
      const vertical = p.orientation === 'vertical' || (p.orientation === 'auto' && h > w * 1.2);
      const L = vertical ? h : w, T = vertical ? w : h;
      kit.rotate(vertical, h);
      kit.begin();
      DRAW[p.style](L, T);
      kit.end();
    },
    /** @param {number} nw @param {number} nh */
    resize(nw, nh) {
      w = nw; h = nh;
      camera.right = w;
      camera.bottom = h;
      camera.updateProjectionMatrix();
    },
    setParam,
    setColors,
    dispose() { kit.dispose(); }
  };
}
