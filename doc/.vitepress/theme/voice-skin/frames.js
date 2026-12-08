// Snapshot of lcards-ks-voice-skin/preview/frames.js at 956e9a9.
// Do not edit: change the plugin, then run npm run sync:voice-skin.
// @third-party lcards-voice-skin: from lcards-ks-voice-skin by Jason Weyermars (Apache-2.0); LICENSE and NOTICE beside this file.
// Frames: the structure (sweeps, elbows, rails, title) plus named slots modules plug into.
//   layout(w, h, o) -> { slots: { name: { x, y, w, h, kinds, def, optional } }, ...geometry }
//   draw(c, w, h, s, p, g, o) draws the structure only (g = the layout result, o = options)
// Rules: the answer gets the biggest slot; optional slots drop out on small screens;
// portrait is a rule of the same frame, not another design. Sizes in dp.
import { K, hash } from './kit.js';

const slot = (x, y, w, h, kinds, def, optional = false) => ({ x, y, w, h, kinds, def, optional });
const small = (w, h) => Math.min(w, h) < 520; // Echo Show 5 class
const dim = (c, w, h, s) => { c.fillStyle = `rgba(0,0,0,${s.bg})`; c.fillRect(0, 0, w, h); };
// the one decorative number cascade of a frame, on black; processing runs it twice as fast
const decor = (c, x, y, w, h, s, p, size = 13) => K.cascade(c, x, y, w, h, s.t, [p.data, p.dark, p.text], size, s.state === 'processing' ? 2 : 1);

export const FRAMES = {
  // ---------------- FULL, Picard ----------------
  deck: {
    name: 'Comm-wave deck', era: 'Picard', look: 'full',
    layout(w, h) {
      const port = h > w, m = 20, sw = port ? 64 : Math.max(90, Math.min(130, w * 0.11)), bandH = 14;
      const bandY = port ? h * 0.3 : h * 0.38, x0 = m + sw + (port ? 22 : 36), bw = w - x0 - m;
      const top = m + 44, waveH = bandY - top - 22;
      const by = bandY + bandH + 40, ansTop = by + (port ? 132 : 76), foot = h - m - 6;
      const withTools = !port && !small(w, h) && w >= 900;
      return {
        m, sw, bandY, bandH, x0,
        slots: {
          wave: slot(x0, top, bw, waveH, ['LEVEL'], 'comb'),
          state: slot(x0, by, port ? bw : bw * 0.3, 60, ['STATE'], 'pair'),
          command: slot(port ? x0 : x0 + bw * 0.3 + 18, port ? by + 70 : by + 6, port ? bw : bw * 0.7 - 18, 50, ['COMMAND'], 'line'),
          answer: slot(x0, ansTop, withTools ? bw * 0.66 : bw, foot - ansTop - (port ? 70 : 0), ['ANSWER'], 'fade'),
          tools: withTools ? slot(x0 + bw * 0.7, ansTop, bw * 0.3, foot - ansTop, ['TOOLS'], 'rows', true)
            : port ? slot(x0, foot - 56, bw, 56, ['TOOLS'], 'dots', true) : null,
        },
      };
    },
    draw(c, w, h, s, p, g, o) {
      dim(c, w, h, s);
      const { m, sw, bandY, bandH, x0 } = g;
      // two facing sweeps meeting in the centre band
      K.elbow(c, m, bandY - 8, sw, bandY - 8 - m, 10, x0 - m + 60, 40, p.structure, 'bl', 14);
      K.elbow(c, m, bandY + bandH + 8, sw, h - m - bandY - bandH - 8, 10, x0 - m + 60, 40, p.structure2, 'tl', 14);
      K.rect(c, x0 + 66, bandY - 3, w - m - x0 - 66, 3, p.dark); K.rect(c, x0 + 66, bandY + bandH, w - m - x0 - 66, 3, p.dark);
      for (let gi = 0; gi < 4; gi++) for (let i = 0; i < 5; i++) K.rect(c, x0 + 80 + gi * ((w - x0) * 0.2) + i * 7, bandY + 2, 3, bandH - 4, gi === 1 && s.state === 'processing' && Math.floor(s.t * 8) % 5 === i ? p.emphasis : p.structure2);
      K.text(c, o.code || '47-1', m + sw - 8, bandY - 18, 13, '#000', 'right', 400, sw - 14);
      K.text(c, o.title, w - m, m + 28, 32, p.emphasis, 'right', 400, w - x0);
      K.text(c, 'VOICE COM WAVE 0018', x0, m + 38, 12, p.structure, 'left');
      K.line(c, x0, m + 42, w - m, m + 42, p.structure2, 2);
      // decoration: a black inset down the lower sweep's arm holding the cascade
      const iy = bandY + bandH + 52, ih = h - m - 14 - iy;
      if (o.decor !== false && ih > 60) { K.rect(c, m + 10, iy, sw - 20, ih, '#000'); decor(c, m + 12, iy + 2, sw - 24, ih - 4, s, p, 12); }
    },
  },

  bracket: {
    name: 'Briefing bracket', era: 'Picard', look: 'full',
    layout(w, h) {
      const port = h > w, m = 22, hdr = 64, bx = m + (port ? 4 : 30), by = m + hdr, bh = h - by - m - 8, sp = port ? 84 : 120;
      const cx = bx + sp + (port ? 22 : 36), cw = w - cx - m - 10, arm = Math.min(cw * 0.6, 460);
      const armEnd = cx + 10 + arm * 0.3, top = port ? by + 100 : by + 40; // portrait: the state row first
      return {
        m, hdr, bx, by, bh, sp, cx, cw, arm,
        slots: {
          level: slot(bx + 12, by + 64, sp - 24, port ? bh - 64 - 64 : Math.max(60, bh - 190), ['LEVEL'], 'ladder'),
          state: port ? slot(cx, by + 40, cw, 48, ['STATE'], 'blocks') : slot(bx + 10, by + bh - 116, sp - 20, 70, ['STATE'], 'blocks'),
          command: slot(cx, top, cw, 52, ['COMMAND'], 'bar'),
          answer: slot(cx + 24, top + 70, cw - 24, by + bh - 44 - top - 70, ['ANSWER'], 'fade'),
          // past the end of the bracket's lower arm, level with it
          tools: small(w, h) || w - m - armEnd < 220 ? null : slot(armEnd + 24, by + bh - 40, w - m - armEnd - 24, 40, ['TOOLS'], 'steps', true),
        },
      };
    },
    draw(c, w, h, s, p, g, o) {
      dim(c, w, h, s);
      const { m, bx, by, bh, sp, cx, arm } = g;
      const hh = 35, ts = K.capSize(c, hh); c.font = `400 ${ts}px Antonio`;
      const tw = Math.min(c.measureText(o.title).width, w * 0.5), barEnd = w - m - 34 - tw - 16;
      K.rect(c, m, m, 60, hh, p.emphasis);
      if (o.decor !== false) { // decoration: the header runs on in short coded segments
        let x = m + 68, k = 0;
        while (x < barEnd - 30) {
          const sw = Math.min(barEnd - x, 44 + Math.floor(hash(k * 7 + 1) * 5) * 14), col = k % 4 === 2 ? p.structure : p.structure2;
          K.rect(c, x, m, sw, 26, col);
          if (sw > 40) K.text(c, String(Math.floor(hash(k * 13 + 2) * 9000) + 1000), x + sw - 5, m + 22, 11, '#000', 'right');
          x += sw + 5; k++;
        }
      } else K.rect(c, m + 68, m, barEnd - m - 68, 26, p.emphasis);
      K.rect(c, m + 68, m + 32, barEnd - m - 68, 3, p.emphasis);
      K.text(c, o.title, w - m - 34, m + hh, ts, p.emphasis, 'right', 400, tw); K.rect(c, w - m - 24, m, 24, hh, p.emphasis);
      // the bracket: a thick C (two elbows) with a thin inner sweep, open toward the text
      K.elbow(c, bx, by, sp, bh / 2, 22, cx - bx + arm * 0.3, 60, p.structure2, 'tl', 40);
      K.elbow(c, bx, by + bh, sp, bh / 2, 22, cx - bx + arm * 0.3, 60, p.structure2, 'bl', 40);
      K.sweep(c, bx + sp + 10, by + 32, cx - bx - sp + arm * 0.3, bh / 2 - 32, 30, p.structure, 2, 'tl');
      K.sweep(c, bx + sp + 10, by + bh - 32, cx - bx - sp + arm * 0.3, bh / 2 - 32, 30, p.structure, 2, 'bl');
      // black insets in the spine for its slots
      for (const k of ['level', 'state']) { const sl = g.slots[k]; if (sl.x < cx) K.rect(c, sl.x - 4, sl.y - 4, sl.w + 8, sl.h + 8, '#000'); }
      K.text(c, o.code || 'R 03 9920', bx + sp - 10, by + 48, 13, '#000', 'right', 400, sp - 14);
    },
  },

  // ---------------- FULL, classic ----------------
  scan: {
    name: 'Scan display', era: 'Classic', look: 'full',
    layout(w, h) {
      const port = h > w, tiny = small(w, h), side = port ? 84 : 140, top = tiny ? 110 : port ? 140 : 160, barH = tiny ? 28 : 36;
      const by = top + 26, px = side + 24, pw = w - px - 14, scopeH = tiny ? 0 : Math.min(140, h * 0.2);
      const py = by + 64 + (port ? 64 : 0), ansTop = py + scopeH + (scopeH ? 18 : 0) + 44; // portrait: the state row first
      return {
        side, top, by, px, pw, py, scopeH, barH,
        slots: {
          band: slot(side + 78, by, w - side - 90, 34, ['LEVEL'], 'band'), // level with the two sweeps' arms
          state: port ? slot(px, by + 64, pw, 48, ['STATE'], 'blocks') : slot(0, by + 120, side, Math.min(200, h - by - 140), ['STATE'], 'blocks'),
          scope: scopeH ? slot(px, py, pw - 40, scopeH, ['LEVEL'], 'comb', true) : null,
          command: slot(px, ansTop - 40, pw, 34, ['COMMAND'], 'line'),
          answer: slot(px, ansTop, pw, h - ansTop - 14, ['ANSWER'], 'fade'),
        },
      };
    },
    draw(c, w, h, s, p, g, o) {
      dim(c, w, h, s);
      const { side, top, by, px, pw, py, scopeH, barH } = g, port = h > w;
      // the title is as tall as the bar it ends (classic headers, tng-1 SCIENCE)
      const ts = K.capSize(c, barH, 500); c.font = `500 ${ts}px Antonio`; const tw = Math.min(c.measureText(o.title).width, w - side - 80);
      // upper column: down from the title bar, then a second piece turning right into the band row;
      // the lower sweep turns right just under it, and both arms run on into the band (tng-4)
      const arm = 15, yA = Math.max(84, top * 0.55);
      K.elbow(c, 0, 0, side, yA, barH, w - 12 - tw - 16, 70, p.structure, 'tl', 40);
      K.elbow(c, 0, by + arm, side, by + arm - yA - 4, arm, side + 70, 50, p.structure, 'bl', 24);
      K.text(c, o.code || 'LCARS 23295', side - 8, Math.min(barH + 46, yA - 8), 15, '#000', 'right', 400, side - 12);
      K.text(c, '01-23564', side - 8, yA + 22, 15, '#000', 'right', 400, side - 12);
      K.text(c, o.title, w - 12, barH, ts, p.structure2, 'right', 500, tw);
      if (o.decor !== false) decor(c, side + 24, barH + 14, w - side - 36, top - barH - 26, s, p);
      K.elbow(c, 0, by + arm + 4, side, h - by - arm - 4, arm, side + 70, 50, p.structure2, 'tl', 24);
      if (port) K.text(c, '02-24156', side - 8, h - 14, 15, '#000', 'right', 400, side - 12);
      if (scopeH) { K.grid(c, px, py, pw - 40, scopeH, 10, 1, p.structure2, 2); K.rect(c, px + pw - 32, py, 10, scopeH, p.text); K.rect(c, px + pw - 16, py, 10, scopeH, p.text); }
    },
  },

  frame: {
    name: 'Classic frame', era: 'Classic', look: 'full',
    layout(w, h) {
      const port = h > w, side = port ? 116 : 176, bar = 30, split = h * (port ? 0.34 : 0.5), cx = side + 44, cw = w - cx - 30;
      return {
        side, bar, split, cx, cw,
        slots: {
          state: slot(0, split * 0.32 + 6, side, split - split * 0.32 - 6, ['STATE'], 'blocks'),
          level: slot(w * (port ? 0.3 : 0.36) + 6, h - bar, w - w * (port ? 0.3 : 0.36) - 6 - 46, bar, ['LEVEL'], 'meter'),
          command: slot(cx, bar + 30, cw, 44, ['COMMAND'], 'line'),
          answer: slot(cx, bar + 86, cw, h - bar - 86 - bar - 26, ['ANSWER'], 'fade'),
        },
      };
    },
    draw(c, w, h, s, p, g, o) {
      dim(c, w, h, s);
      const { side, bar, split } = g, port = h > w;
      K.elbow(c, 0, 0, side, split * 0.32, bar, w * 0.62, 70, p.structure, 'tl');
      K.rect(c, w * 0.62 + 6, 0, w - w * 0.62 - 6 - 46, bar, p.structure2); K.pill(c, w - 40, 0, 40, bar, p.emphasis, false, true);
      K.text(c, o.title, w - 52, bar - 6, 24, '#000', 'right', 500, w * 0.36 - 70);
      const ly = split + 6, lh = h - ly - 76; K.rect(c, 0, ly, side, lh, p.structure2);
      if (o.decor !== false) { K.rect(c, 12, ly + 12, side - 24, lh - 24, '#000'); decor(c, 14, ly + 14, side - 28, lh - 28, s, p); }
      else K.text(c, '0' + String(Math.round(side * 3.7)), side - 10, ly + lh - 10, 18, '#000', 'right', 500);
      K.elbow(c, 0, h, side, 70, bar, w * (port ? 0.3 : 0.36), 70, p.structure, 'bl');
      K.pill(c, w - 40, h - bar, 40, bar, p.structure, false, true);
    },
  },

  // ---------------- DOCKED ----------------
  header: {
    name: 'Header bar', era: 'Picard', look: 'docked',
    layout(w, h) { const bh = 104, bw = Math.min(760, w - 48), x = (w - bw) / 2, y = h - 24 - bh;
      return { x, y, bw, bh, slots: {
        state: slot(x + 12, y + 8, 230, 32, ['STATE'], 'header'),
        level: slot(x + 252, y + 12, bw - 264, 24, ['LEVEL'], 'meter'),
        answer: slot(x + 30, y + 48, bw - 42, bh - 56, ['ANSWER'], 'fade'),
      } }; },
    draw(c, w, h, s, p, g) { K.rect(c, g.x, g.y, g.bw, g.bh, 'rgba(0,0,0,0.92)'); K.rect(c, g.x + 12, g.y + 48, 4, g.bh - 58, p.structure2); },
  },
  // a small bracket (the full Briefing bracket in miniature): its spine holds the level
  bracketbar: {
    name: 'Bracket bar', era: 'Picard', look: 'docked',
    layout(w, h) { const bh = 124, bw = Math.min(760, w - 48), x = (w - bw) / 2, y = h - 24 - bh, sp = 60;
      return { x, y, bw, bh, sp, slots: {
        level: slot(x + 10, y + 30, sp - 20, bh - 60, ['LEVEL'], 'ladder'),
        state: slot(x + sp + 26, y + 20, 240, 30, ['STATE'], 'header'),
        answer: slot(x + sp + 26, y + 56, bw - sp - 38, bh - 70, ['ANSWER'], 'fade'),
      } }; },
    draw(c, w, h, s, p, g) {
      const { x, y, bw, bh, sp } = g;
      K.rect(c, x + sp, y, bw - sp, bh, 'rgba(0,0,0,0.92)');
      K.elbow(c, x, y, sp, bh / 2, 10, 140, 30, p.structure2, 'tl', 14);
      K.elbow(c, x, y + bh, sp, bh / 2, 10, 140, 30, p.structure2, 'bl', 14);
      K.sweep(c, x + sp + 8, y + 16, 120, bh / 2 - 16, 16, p.structure, 2, 'tl');
      K.sweep(c, x + sp + 8, y + bh - 16, 120, bh / 2 - 16, 16, p.structure, 2, 'bl');
      K.rect(c, x + 6, y + 26, sp - 12, bh - 52, '#000');
    },
  },
  pillbar: {
    name: 'Pill bar', era: 'Classic', look: 'docked',
    layout(w, h) { const bh = 64, bw = Math.min(760, w - 48), x = (w - bw) / 2, y = h - 24 - bh;
      return { x, y, bw, bh, slots: {
        state: slot(x, y, 160, bh, ['STATE'], 'pill'),
        answer: slot(x + 172, y + 8, bw - 172 - 172, bh - 16, ['ANSWER'], 'ticker'),
        level: slot(x + bw - 160, y + 12, 120, bh - 24, ['LEVEL'], 'ladder'),
      } }; },
    draw(c, w, h, s, p, g) {
      const mx = g.x + 166, mw = g.bw - 332; K.rect(c, mx, g.y, mw, g.bh, '#000'); K.rect(c, mx, g.y, mw, 6, p.structure); K.rect(c, mx, g.y + g.bh - 6, mw, 6, p.structure);
      K.rect(c, g.x + g.bw - 166, g.y, 132, g.bh, '#000'); K.pill(c, g.x + g.bw - 34, g.y, 34, g.bh, p.structure, false, true);
    },
  },
  strip: {
    name: 'Strip', era: 'Classic', look: 'docked',
    layout(w, h) { const bh = 84, bw = Math.min(760, w - 48), x = (w - bw) / 2, y = h - 24 - bh;
      return { x, y, bw, bh, slots: {
        state: slot(x + 82, y + 12, 136, bh - 24, ['STATE'], 'pair'),
        answer: slot(x + 236, y + 10, bw - 236 - 110, bh - 20, ['ANSWER'], 'fade'),
        level: slot(x + bw - 100, y, 54, bh, ['LEVEL'], 'block'),
      } }; },
    draw(c, w, h, s, p, g) {
      K.pill(c, g.x, g.y, 72, g.bh, p.structure, true, false);
      K.rect(c, g.x + 76, g.y, 146, g.bh, '#000'); K.rect(c, g.x + 76, g.y, 146, 6, p.structure); K.rect(c, g.x + 76, g.y + g.bh - 6, 146, 6, p.structure);
      K.text(c, String(Math.round(s.lvl * 99)).padStart(2, '0'), g.x + 64, g.y + 36, 26, '#000', 'right', 500); K.text(c, '008', g.x + 64, g.y + 70, 22, '#000', 'right', 500);
      const mx = g.x + 226, mw = g.bw - 226 - 106; K.rect(c, mx, g.y, mw, g.bh, '#000'); K.rect(c, mx, g.y, mw, 6, p.structure2); K.rect(c, mx, g.y + g.bh - 6, mw, 6, p.structure2);
      K.rect(c, g.x + g.bw - 104, g.y, 58, g.bh, '#000'); K.pill(c, g.x + g.bw - 40, g.y, 40, g.bh, p.structure2, false, true);
    },
  },
};
