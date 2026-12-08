// Snapshot of lcards-ks-voice-skin/preview/modules.js at 956e9a9.
// Do not edit: change the plugin, then run npm run sync:voice-skin.
// @third-party lcards-voice-skin: from lcards-ks-voice-skin by Jason Weyermars (Apache-2.0); LICENSE and NOTICE beside this file.
// Modules: each draws itself in any box of its size class.
//   draw(c, b, s, p): c canvas 2D, b {x, y, w, h} in dp, s turn snapshot, p palette (roles)
// s: { t seconds, state: listening|processing|responding|idle|announcement, lvl 0..1 eased,
//      avg slow average, hist [levels, newest last], dt }
// Motion rules: listening follows the voice; processing has its own idle motion (KS sends
// level 0 while thinking); responding follows the answer audio; idle is still.
import { K, rgba, lerp, hash, speakerColour } from './kit.js';

const talking = (s) => s.state === 'listening' || s.state === 'responding' || s.state === 'announcement';
const v = (s) => Math.min(1, s.lvl * 1.4); // speech rarely reaches 1
const levelCol = (s, p) => (s.state === 'responding' || s.state === 'announcement' ? p.speak : p.listen);
// A band-shaped module in a tall slot turns a quarter (its start at the bottom): the drawing
// gets a box with w and h swapped and rot set, and leaves out its small labels.
const turns = (draw) => function (c, b, s, p) {
  if (b.h <= b.w * 1.2) return draw.call(this, c, b, s, p);
  c.save(); c.translate(b.x, b.y + b.h); c.rotate(-Math.PI / 2);
  draw.call(this, c, { x: 0, y: 0, w: b.h, h: b.w, rot: true }, s, p); c.restore();
};

// ======================= LEVEL =======================
export const LEVEL = {
  // Mirrored comb ("com wave"): history scrolls left, newest on the right
  comb: {
    title: 'Comb (com wave)',
    draw: turns(function (c, b, s, p) {
      const bar = Math.max(2, Math.round(b.w / 160)), gap = bar, n = Math.floor(b.w / (bar + gap)), mid = b.y + b.h / 2;
      const col = levelCol(s, p);
      for (let i = 0; i < n; i++) {
        let val = s.hist[s.hist.length - n + i] ?? 0;
        if (s.state === 'processing') val = 0.08 + 0.06 * Math.sin(i * 0.35 - s.t * 6); // a travelling ripple
        const hh = Math.max(2, val * b.h * 0.95);
        K.rect(c, b.x + i * (bar + gap), mid - hh / 2, bar, hh, col);
      }
      K.rect(c, b.x, mid - 0.75, b.w, 1.5, rgba(col, 0.7));
    }),
  },

  // Spectrum ("crystalization integrity"): dense thin lines, a two-colour gradient, ring nodes on peaks
  spectrum: {
    title: 'Spectrum (crystallization)',
    draw: turns(function (c, b, s, p) {
      K.grid(c, b.x, b.y, b.w, b.h, Math.max(4, Math.round(b.w / 70)), 4, rgba(p.structure2, 0.35), 1);
      const n = Math.floor(b.w / 3), mid = b.y + b.h * 0.55, amp = talking(s) ? 0.15 + v(s) * 0.85 : 0.12;
      const peaks = [];
      for (let i = 0; i < n; i++) {
        const f = i / n, band = 0.5 + 0.5 * Math.sin(f * 9 + s.t * 1.3) * Math.sin(f * 3.1 - s.t * 0.7);
        const jitter = hash(i * 7 + Math.floor(s.t * (s.state === 'processing' ? 4 : 12)));
        const scan = s.state === 'processing' ? Math.max(0, 1 - Math.abs(f - ((s.t * 0.5) % 1)) * 8) : 0;
        const short = b.h < 120 ? 1.35 : 1;
        const hgt = b.h * 0.9 * Math.min(1, ((band * 0.7 + jitter * 0.3) * amp + scan * 0.6) * short);
        c.globalAlpha = (b.h < 120 ? 0.65 : 0.45) + 0.35 * jitter;
        K.rect(c, b.x + i * 3, mid - hgt * 0.6, 1.5, hgt, lerp(p.data, p.data2, band));
        if (i % Math.max(1, Math.floor(n / 6)) === 3) peaks.push([b.x + i * 3, mid - hgt * 0.6]);
      }
      c.globalAlpha = 1;
      for (const [x, y] of peaks) { K.ring(c, x, y, 5, p.text, 1.5); if (!b.rot) K.text(c, String(Math.round((y - b.y) * 3)).padStart(3, '0'), x + 8, y + 4, 10, p.data2); }
    }),
  },

  // Matrix scan: translucent blocks clustered about a centre, in a bracketed grid; spread follows the voice
  matrix: {
    title: 'Matrix scan',
    draw(c, b, s, p) {
      K.grid(c, b.x, b.y, b.w, b.h, 6, 6, rgba(p.structure2, 0.45), 1);
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2, cell = Math.max(6, Math.round(Math.min(b.w, b.h) / 14));
      const spread = s.state === 'processing' ? 0.35 + 0.1 * Math.sin(s.t * 3) : talking(s) ? 0.25 + v(s) * 0.75 : 0.18;
      const col = levelCol(s, p);
      // Blocks sit at fixed, centre-weighted places (|u|^1.8) over the whole panel and light from the
      // centre out: as it spreads, outer blocks join and the core grows brighter, so the centre
      // never thins out; as it contracts the edges go dark first.
      for (let k = 0; k < 180; k++) {
        const a = hash(k * 13) * 2 - 1, bb = hash(k * 29 + 1) * 2 - 1;
        const dx = Math.sign(a) * Math.abs(a) ** 1.8, dy = Math.sign(bb) * Math.abs(bb) ** 1.8, r = Math.min(1, Math.hypot(dx, dy));
        if (r > spread) continue;
        const life = hash(k * 31 + Math.floor(s.t * 3 + hash(k) * 3));
        const w = cell * (1 + Math.round(hash(k * 3) * 3)), h = cell * (1 + Math.round(hash(k * 5) * 2));
        const x = cx + dx * b.w * 0.45 - w / 2, y = cy + dy * b.h * 0.42 - h / 2;
        c.globalAlpha = (0.1 + 0.3 * life) * (0.6 + 0.7 * spread) * (1 - 0.6 * (r / spread));
        K.rect(c, Math.round(x / cell) * cell, Math.round(y / cell) * cell, w, h, col);
      }
      c.globalAlpha = 0.5; K.rect(c, cx - cell / 2, b.y + b.h * 0.12, cell, b.h * 0.76, col); K.rect(c, b.x + b.w * 0.1, cy - cell / 2, b.w * 0.8, cell, col);
      c.globalAlpha = 1;
      const bw = Math.min(b.w * 0.6, b.h * 1.2) * (0.8 + 0.2 * spread);
      K.brackets(c, cx - bw / 2, b.y + b.h * 0.2, bw, b.h * 0.6, p.structure, 12, 3);
      if (s.state === 'processing') K.ring(c, cx, cy, cell * 1.2 + (s.t * 20) % cell, p.text, 1.5);
    },
  },

  // Helix: two strands crossing (a double helix seen side on). The lens between two crossings
  // carries stripes and a code; letters sit at the crossings. The wavelength follows the slot's
  // thickness so it tiles at any length; a tall slot runs it vertically.
  helix: {
    title: 'Helix',
    draw(c, b, s, p) {
      const vertical = b.h > b.w * 1.2;
      c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip();
      // local frame: L along the helix, T across it
      if (vertical) { c.translate(b.x, b.y + b.h); c.rotate(-Math.PI / 2); } else c.translate(b.x, b.y);
      const L = vertical ? b.h : b.w, T = vertical ? b.w : b.h;
      const rail = vertical ? 0 : 16, mid = rail + (T - rail) / 2, lam = (T - rail) * 1.7, half = lam / 2;
      const speed = s.state === 'processing' ? lam * 0.9 : lam * 0.22, off = (s.t * speed) % lam;
      const amp = (T - rail) * 0.4 * (talking(s) ? 0.72 + 0.28 * v(s) : s.state === 'idle' ? 0.6 : 0.8);
      const y1 = (x) => mid + amp * Math.sin((2 * Math.PI * (x + off)) / lam), y2 = (x) => 2 * mid - y1(x);
      const first = Math.floor(off / half) - 1, n = Math.ceil(L / half) + 3; // every lens from just before 0 to just past L
      if (rail) K.line(c, 0, 6, L, 6, p.structure2, 2);
      for (let k = first; k < first + n; k++) {
        const xa = k * half - off, xb = xa + half, id = k + Math.floor((s.t * speed) / lam) * 2;
        if (xb < 0) continue;
        if (xb < -half || xa > L + half) continue;
        const col = hash(id * 17 + 3) > 0.62 ? p.data2 : p.data;
        // the lens between the two strands from crossing xa to crossing xb
        c.beginPath(); c.moveTo(xa, mid);
        for (let x = xa; x <= xb; x += 3) c.lineTo(x, y1(x));
        for (let x = xb; x >= xa; x -= 3) c.lineTo(x, y2(x));
        c.closePath();
        c.save(); c.clip();
        for (let r = 0; r < 7; r++) { c.globalAlpha = 0.2 + 0.45 * hash(id * 7 + r); K.rect(c, xa + hash(id * 11 + r) * half, rail, 2 + hash(r + id * 3) * 7, T - rail, col); }
        c.globalAlpha = 1; c.restore();
        c.strokeStyle = col; c.lineWidth = 2.5; c.stroke();
        if (half > 64 && !vertical) K.text(c, String(Math.floor(hash(id * 3) * 9e6)).padStart(7, '0'), (xa + xb) / 2, mid + 6, Math.min(16, half * 0.15), col, 'center', 400, half * 0.8);
        if (rail) { K.rect(c, xa - 0.75, 6, 1.5, 6, p.structure2); K.text(c, 'GCAT'[Math.floor(hash(id * 5) * 4)], (xa + xb) / 2, 13, 11, p.structure, 'center'); }
      }
      c.restore();
    },
  },

  // Segmented meter with a letter cap (fine Picard segments)
  meter: {
    title: 'Segmented meter',
    draw: turns(function (c, b, s, p) {
      const rows = b.h > 70 ? 3 : 1, rh = Math.min(26, (b.h - (rows - 1) * 8) / rows);
      for (let r = 0; r < rows; r++) {
        const y = b.y + r * (rh + 8) + (b.h - rows * rh - (rows - 1) * 8) / 2, capW = rh * 1.1, n = Math.max(8, Math.floor((b.w - capW) / 9));
        const val = s.state === 'processing' ? (r === 1 ? (s.t * 0.7 + r * 0.3) % 1 : 0) : r === 0 ? v(s) : r === 1 ? Math.min(1, s.avg * 1.4) : v(s) * (0.6 + 0.4 * Math.sin(s.t * 3));
        const segW = (b.w - capW - n * 2) / n, lit = Math.round(val * n);
        for (let i = 0; i < n; i++) K.rect(c, b.x + i * (segW + 2), y, segW, rh, i < lit ? (r === 1 && s.state === 'processing' ? p.emphasis : levelCol(s, p)) : p.dark);
        K.pill(c, b.x + b.w - capW, y, capW, rh, p.structure2, false, true);
        if (!b.rot) K.text(c, 'IBE'[r], b.x + b.w - capW / 2 - 1, y + rh * 0.75, rh * 0.62, '#000', 'center');
      }
    }),
  },

  // Ladder: stacked bars lit from the bottom, brightness falling with each step
  ladder: {
    title: 'Ladder',
    draw(c, b, s, p) {
      const cols = Math.max(1, Math.floor(b.w / 60)), n = Math.max(6, Math.floor(b.h / 12)), gap = 4, bh = (b.h - gap * (n - 1)) / n, cw = (b.w - (cols - 1) * 10) / cols;
      for (let k = 0; k < cols; k++) {
        const val = s.state === 'processing' ? 0.5 + 0.5 * Math.sin(s.t * 4 + k) : v(s) * (0.7 + 0.3 * hash(k + Math.floor(s.t * 10)));
        const lit = Math.round(val * n);
        for (let i = 0; i < n; i++) { const on = i < lit; c.globalAlpha = on ? 1 - (i / n) * 0.55 : 1; K.rect(c, b.x + k * (cw + 10), b.y + b.h - (i + 1) * (bh + gap) + gap, cw, bh, on ? levelCol(s, p) : p.dark); }
        c.globalAlpha = 1;
      }
    },
  },

  // Classic marker band: a segmented band with a triangle riding on it
  band: {
    title: 'Marker band (classic)',
    // tall enough (28 dp and up): two rows, the top in structure and the bottom in structure2, so
    // a frame's two sweeps can run on into them (tng-4); a marker rides in each row
    draw: turns(function (c, b, s, p) {
      const pos = s.state === 'processing' ? (Math.sin(s.t * 2) * 0.5 + 0.5) : v(s), avg = Math.min(1, s.avg * 1.4);
      if (b.h >= 28 && !b.rot) {
        const rh = (b.h - 4) / 2, y2 = b.y + rh + 4;
        const row = (y, n, main, other, seed) => { let x = b.x, i = 0;
          while (x < b.x + b.w - 4) { const sw = Math.min(b.x + b.w - x, b.w / n * (0.7 + hash(seed + i) * 0.7));
            K.rect(c, x, y, sw - 4, rh, x > b.x + b.w * 0.8 ? p.alert : hash(seed * 3 + i) > 0.8 ? other : main); x += sw; i++; } };
        row(b.y, 9, p.structure, p.structure2, 11); row(y2, 16, p.structure2, p.structure, 29);
        K.tri(c, b.x + pos * (b.w - 6) + 3, b.y + rh, rh * 0.75, p.data); K.tri(c, b.x + avg * (b.w - 6) + 3, y2, rh * 0.75, p.data2, true);
        return;
      }
      const n = 14, bh = Math.min(22, b.h * 0.35), y = b.y + b.h / 2 - bh / 2, sw = b.w / n;
      for (let i = 0; i < n; i++) K.rect(c, b.x + i * sw, y, sw - 3, bh, i > n - 4 ? p.alert : i % 5 === 3 ? p.structure2 : p.structure);
      K.tri(c, b.x + pos * (b.w - 6) + 3, y, 11, p.data); K.tri(c, b.x + avg * (b.w - 6) + 3, y + bh, 11, p.data2, true);
    }),
  },

  // Classic fill block: one tall block filling upward, with a scale
  block: {
    title: 'Fill block (classic)',
    draw(c, b, s, p) {
      const w = Math.min(b.w * 0.4, 60), x = b.x + (b.w - w) / 2;
      K.rect(c, x, b.y, w, b.h, p.dark);
      const val = s.state === 'processing' ? 0.5 + 0.5 * Math.sin(s.t * 3) : v(s);
      K.rect(c, x, b.y + b.h * (1 - val), w, b.h * val, levelCol(s, p));
      for (let i = 0; i <= 10; i++) K.rect(c, x + w + 6, b.y + (i * b.h) / 10 - 1, i % 5 ? 8 : 16, 2, p.structure);
      K.text(c, String(Math.round(val * 99)).padStart(2, '0'), x - 8, b.y + 22, 22, p.structure, 'right', 500);
    },
  },
};

// ======================= STATE =======================
const WORD = { listening: 'LISTENING', processing: 'PROCESSING', responding: 'RESPONDING', idle: 'STANDBY', announcement: 'ANNOUNCEMENT' };
const blinkOn = (s) => s.state !== 'processing' || Math.floor(s.t * 2.2) % 2 === 0;

export const STATE = {
  // Word pair: label over value (VOICE ANALYSIS / INCONCLUSIVE)
  pair: {
    title: 'Word pair',
    draw(c, b, s, p) {
      K.rect(c, b.x, b.y, 6, b.h, s.state === 'idle' ? p.dark : p.text);
      const size = Math.min(b.h * 0.42, 40);
      const who = s.nameOnState && s.speaker; // a frame without a command place names the speaker here
      K.text(c, who ? s.speaker.toUpperCase() : 'COMM LINK', b.x + 16, b.y + size * 0.85, size * 0.7, who ? speakerColour(s, p) : p.structure, 'left', who ? 500 : 400, b.w - 20);
      K.text(c, WORD[s.state], b.x + 16, b.y + size * 0.85 + size * 1.05, size, blinkOn(s) ? (s.state === 'idle' ? p.structure2 : p.emphasis) : p.structure2, 'left', 400, b.w - 20);
    },
  },
  // Phase blocks: one per phase, the current one lit. Side by side in a band, stacked otherwise.
  // Inactive blocks recede (dark, dim text); processing runs a sweep through the lit block.
  blocks: {
    title: 'Phase blocks',
    draw(c, b, s, p) {
      const keys = ['listening', 'processing', 'responding'], row = b.w / b.h > 2.5, gap = 5;
      const bw = row ? (b.w - gap * 2) / 3 : b.w, bh = row ? b.h : (b.h - gap * 2) / 3;
      keys.forEach((k, i) => {
        const x = b.x + (row ? i * (bw + gap) : 0), y = b.y + (row ? 0 : i * (bh + gap));
        const on = s.state === k || (k === 'responding' && s.state === 'announcement');
        K.rect(c, x, y, bw, bh, on ? p.emphasis : p.dark);
        K.rect(c, x, y, 5, bh, on ? p.text : p.structure2);
        if (on && s.state === 'processing') { const sx = x + 5 + ((s.t * 0.9) % 1) * (bw - 30); c.globalAlpha = 0.45; K.rect(c, sx, y, 24, bh, p.text); c.globalAlpha = 1; }
        const size = Math.min(22, bh * 0.42, bw * 0.16);
        K.text(c, String(i + 1).padStart(2, '0'), x + 12, y + size * 0.9 + 4, size * 0.6, on ? '#000' : p.structure2, 'left');
        K.text(c, k === 'responding' && s.state === 'announcement' ? 'ANNOUNCE' : WORD[k], x + bw - 8, y + bh - 7, size, on ? '#000' : p.structure2, 'right', 500, bw - 34);
      });
    },
  },
  // Square + word (header style): the square carries the phase colour
  header: {
    title: 'Square + word',
    draw(c, b, s, p) {
      const col = s.state === 'idle' ? p.structure2 : s.state === 'processing' ? (blinkOn(s) ? p.emphasis : p.structure2) : s.state === 'listening' ? p.listen : p.speak;
      const who = s.nameOnState && s.speaker ? s.speaker.toUpperCase() + ' › ' : ''; // the speaker, in a frame without a command place
      const word = WORD[s.state]; c.font = '400 100px Antonio'; const per = c.measureText(who + word).width / 100; // width per dp of size
      const side = Math.min(b.h * 0.7, 44), sideSize = Math.min(side, (b.w - side * 0.5) / per);
      if (b.h > b.w * 0.6 && sideSize < side * 0.75) { // narrow: a bar over the word, the word at full width
        const bar = Math.min(10, b.h * 0.15), size = Math.min(b.h * 0.5, b.w / per);
        K.rect(c, b.x, b.y, b.w, bar, col);
        K.text(c, word, b.x, b.y + bar + 6 + size * 0.8, size, col, 'left');
        return;
      }
      const q = Math.min(sideSize * 0.72, b.h * 0.5), gap = Math.max(6, q * 0.4), y = b.y + (b.h + sideSize * 0.7) / 2;
      K.rect(c, b.x, y - q, q, q, col);
      let wx = b.x + q + gap;
      if (who) { c.font = `400 ${sideSize}px Antonio`; const ww = c.measureText(who).width; K.text(c, who, wx, y, sideSize, speakerColour(s, p), 'left', 400); wx += ww; }
      K.text(c, word, wx, y, sideSize, col, 'left', 400, b.x + b.w - wx);
    },
  },
  // Pill (classic end cap) holding the word
  pill: {
    title: 'Pill (classic)',
    draw(c, b, s, p) {
      const h = Math.min(b.h, 60), y = b.y + (b.h - h) / 2;
      K.pill(c, b.x, y, b.w, h, s.state === 'idle' ? p.structure2 : blinkOn(s) ? p.emphasis : p.structure, true, false);
      const who = s.nameOnState && s.speaker ? s.speaker.toUpperCase() + ' › ' : '';
      K.text(c, who + WORD[s.state], b.x + b.w - 10, y + h - 10, Math.min(24, h * 0.42), '#000', 'right', 500, b.w - h / 2 - 14);
    },
  },
};

// ======================= TEXT =======================
// s.cmd (what was said), s.ans (answer so far, streamed), s.tools (tool lines), s.sc (text scale).
// The answer is the point of the display: mixed case, left-aligned, on plain black.
// With conversation text off these draw nothing; frames must look complete without them.
function wrap(c, str, w, size, weight = 400) {
  c.font = `${weight} ${size}px Antonio`; const out = []; let line = '';
  for (const word of String(str).split(/\s+/).filter(Boolean)) {
    const t = line ? line + ' ' + word : word;
    if (line && c.measureText(t).width > w) { out.push(line); line = word; } else line = t;
  }
  if (line) out.push(line); return out;
}
const ansSize = (b, s) => Math.max(16, Math.min(34, b.h / 4.2, b.w / 14)) * s.sc;

export const ANSWER = {
  // Fade: newest lines in view, older lines fade toward the top
  fade: {
    title: 'Answer: fade',
    draw(c, b, s, p) {
      if (!s.ans) return;
      const size = ansSize(b, s), step = size * 1.22, lines = wrap(c, s.ans, b.w, size), fit = Math.max(1, Math.floor(b.h / step)), shown = lines.slice(-fit);
      shown.forEach((l, i) => { c.globalAlpha = lines.length > fit ? Math.min(1, 0.3 + 0.7 * (i / Math.max(1, fit - 2))) : 1; K.text(c, l, b.x, b.y + (i + 1) * step - size * 0.22, size, p.text); });
      c.globalAlpha = 1;
    },
  },
  // Pages: the answer in pages with a counter; follows the newest page while streaming, then steps through
  pages: {
    title: 'Answer: pages',
    draw(c, b, s, p) {
      if (!s.ans) return;
      const size = ansSize(b, s), step = size * 1.22, foot = 22, lines = wrap(c, s.ans, b.w, size), fit = Math.max(1, Math.floor((b.h - foot) / step));
      const pages = Math.max(1, Math.ceil(lines.length / fit)), page = s.streaming ? pages - 1 : Math.floor(s.t / 5) % pages;
      lines.slice(page * fit, page * fit + fit).forEach((l, i) => K.text(c, l, b.x, b.y + (i + 1) * step - size * 0.22, size, p.text));
      if (pages > 1) {
        const y = b.y + b.h - 6; K.line(c, b.x, y - 14, b.x + b.w, y - 14, p.structure2, 1.5);
        for (let i = 0; i < pages; i++) K.rect(c, b.x + i * 14, y - 8, 10, 8, i === page ? p.data : p.dark);
        K.text(c, `${String(page + 1).padStart(2, '0')} / ${String(pages).padStart(2, '0')}`, b.x + b.w, y, 14, p.data, 'right');
      }
    },
  },
  // Ticker: one line for docked bars; the newest words stay in view while streaming, then it scrolls through
  ticker: {
    title: 'Answer: ticker',
    draw(c, b, s, p) {
      if (!s.ans) return;
      const size = Math.min(b.h * 0.6, 22 * s.sc); c.font = `400 ${size}px Antonio`;
      const w = c.measureText(s.ans).width, y = b.y + b.h / 2 + size * 0.35;
      c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip();
      let x = b.x;
      if (w > b.w) x = s.streaming ? b.x + b.w - w : b.x - ((s.t * 70) % (w + b.w * 0.5)) + b.w * 0.25;
      K.text(c, s.ans, x, y, size, p.text);
      c.restore();
      if (w > b.w) { const g = c.createLinearGradient(b.x, 0, b.x + 30, 0); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(b.x, b.y, 30, b.h); }
    },
  },
};

const cmdSize = (b, s) => Math.max(14, Math.min(26, b.h * 0.5)) * s.sc;
export const COMMAND = {
  // Light bar with an accent end tab, the command in black capitals, right-aligned
  bar: {
    title: 'Command: light bar',
    draw(c, b, s, p) {
      const h = Math.min(b.h, 48 * s.sc), y = b.y + (b.h - h) / 2;
      K.rect(c, b.x, y, b.w - 20, h, s.cmd ? p.structure : p.dark); K.rect(c, b.x + b.w - 14, y, 14, h, s.cmd ? p.data : p.dark);
      K.rect(c, b.x + 8, y + 8, 6, 6, '#000');
      let tab = 0;
      if (s.cmd && s.speaker) { // who is talking: a tab in their colour at the start of the bar
        const ns = Math.min(h * 0.5, 22 * s.sc); c.font = `500 ${ns}px Antonio`;
        tab = Math.min(c.measureText(s.speaker.toUpperCase()).width + 28, b.w * 0.4);
        K.rect(c, b.x, y, tab, h, speakerColour(s, p));
        K.text(c, s.speaker.toUpperCase(), b.x + 12, y + h * 0.5 + ns * 0.36, ns, '#000', 'left', 500, tab - 18);
        tab += 6;
      }
      if (s.cmd) {
        // one line: shrink to fit down to 70%, then keep the end of the command after an ellipsis
        const full = Math.min(h * 0.55, 26 * s.sc), room = b.w - 50 - tab; let str = s.cmd.toUpperCase(), size = full;
        c.font = `400 ${size}px Antonio`; const w = c.measureText(str).width;
        if (w > room) size = Math.max(full * 0.7, full * room / w);
        c.font = `400 ${size}px Antonio`;
        while (c.measureText(str).width > room && str.includes(' ')) str = '… ' + str.replace(/^…\s*/, '').split(' ').slice(1).join(' ');
        K.text(c, str, b.x + b.w - 30, y + h * 0.5 + size * 0.36, size, '#000', 'right');
      }
    },
  },
  // A plain line: small accent capitals after a short tick
  line: {
    title: 'Command: line',
    draw(c, b, s, p) {
      if (!s.cmd) return;
      const size = cmdSize(b, s) * 0.8;
      K.rect(c, b.x, b.y + size * 0.2, 8, size * 0.8, s.speaker ? speakerColour(s, p) : p.emphasis);
      let name = 0; // who is talking, before the command in their colour
      if (s.speaker) { const n = s.speaker.toUpperCase() + ' ›'; c.font = `500 ${size}px Antonio`; name = c.measureText(n).width + size * 0.4; K.text(c, n, b.x + 18, b.y + size, size, speakerColour(s, p), 'left', 500); }
      const lines = wrap(c, s.cmd.toUpperCase(), b.w - 22 - name, size);
      lines.slice(0, Math.max(1, Math.floor(b.h / (size * 1.2)))).forEach((l, i) => K.text(c, l, b.x + 18 + name, b.y + size * (1 + i * 1.2), size, p.emphasis));
    },
  },
  // A label over the command, as in the word-pair state
  pair: {
    title: 'Command: pair',
    draw(c, b, s, p) {
      if (!s.cmd) return;
      const size = cmdSize(b, s); K.rect(c, b.x, b.y, 4, b.h, p.structure2);
      // The label names who is talking, in their colour, when Kiosk Satellite knows
      K.text(c, s.speaker ? s.speaker.toUpperCase() : 'COMMAND', b.x + 12, b.y + size * 0.6, size * 0.55, s.speaker ? speakerColour(s, p) : p.structure2, 'left', s.speaker ? 500 : 400);
      const lines = wrap(c, s.cmd, b.w - 14, size), fit = Math.max(1, Math.floor((b.h - size * 0.8) / (size * 1.15)));
      const shown = lines.slice(0, fit); if (lines.length > fit) shown[fit - 1] = shown[fit - 1].replace(/\s*\S+$/, '') + ' …';
      shown.forEach((l, i) => K.text(c, l, b.x + 12, b.y + size * 0.8 + (i + 1) * size * 1.1, size, p.structure));
    },
  },
};

export const TOOLS = {
  // Readout rows: accent tick, a code block and the tool line
  rows: {
    title: 'Tools: readout rows',
    draw(c, b, s, p) {
      const rh = Math.max(18, Math.min(26, b.h / 4)) * Math.min(1.3, s.sc), fit = Math.max(1, Math.floor(b.h / (rh + 6)));
      s.tools.slice(-fit).forEach((tl, i) => {
        const y = b.y + i * (rh + 6), last = i === Math.min(fit, s.tools.length) - 1;
        K.rect(c, b.x, y, 4, rh, last && s.state === 'processing' ? p.emphasis : p.structure2);
        K.rect(c, b.x + 10, y, 46, rh, p.dark);
        K.text(c, String(s.tools.length - Math.min(fit, s.tools.length) + i + 1).padStart(2, '0'), b.x + 50, y + rh * 0.75, rh * 0.6, p.structure, 'right');
        K.text(c, tl, b.x + 66, y + rh * 0.76, rh * 0.68, last ? p.text : p.structure, 'left', 400, b.w - 70);
      });
    },
  },
  // Step counter: PROCESS :: n / n over a rule with a square per tool
  steps: {
    title: 'Tools: step counter',
    draw(c, b, s, p) {
      const n = s.tools.length, size = Math.min(22, b.h * 0.42);
      const label = n ? `PROCESS :: ${n} / ${n}` : s.state === 'processing' ? 'PROCESS :: …' : 'PROCESS :: -';
      K.text(c, label, b.x + b.w, b.y + size, size, p.data, 'right');
      K.line(c, b.x, b.y + size + 8, b.x + b.w, b.y + size + 8, p.data, 2);
      for (let i = 0; i < Math.max(n, 1); i++) K.rect(c, b.x + b.w - (i + 1) * 14, b.y + size + 14, 10, 8, i < n ? p.data : p.dark);
      if (n && b.h > 60) K.text(c, s.tools[n - 1], b.x + b.w, b.y + size + 44, Math.min(18, size * 0.8), p.structure, 'right', 400, b.w);
    },
  },
  // Dot row: one dot per tool, filled as they run, the latest tool beside them
  dots: {
    title: 'Tools: dot row',
    draw(c, b, s, p) {
      const n = Math.max(s.tools.length, 3), r = Math.min(5, b.h / 6), y = b.y + Math.min(b.h / 2, 14);
      for (let i = 0; i < n; i++) K.dot(c, b.x + r + i * (r * 3), y, r, i < s.tools.length ? p.data : p.dark);
      if (s.state === 'processing') K.dot(c, b.x + r + s.tools.length * (r * 3), y, r, Math.floor(s.t * 3) % 2 ? p.emphasis : p.dark);
      if (s.tools.length) K.text(c, s.tools.at(-1), b.x + n * r * 3 + 10, y + 6, Math.min(18, b.h * 0.6), p.structure, 'left', 400, b.w - n * r * 3 - 10);
    },
  },
};
