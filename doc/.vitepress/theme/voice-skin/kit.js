// Snapshot of lcards-ks-voice-skin/preview/kit.js at 956e9a9.
// Do not edit: change the plugin, then run npm run sync:voice-skin.
// @third-party lcards-voice-skin: from lcards-ks-voice-skin by Jason Weyermars (Apache-2.0); LICENSE and NOTICE beside this file.
// Drawing kit shared by the preview pages. Only what android.graphics.Canvas has
// (rects, paths with arcs, text, clip, alpha), so modules port to Java 1:1. Sizes in dp.
// Colours are roles: structure, structure2, dark, emphasis, data, data2, text, alert, plus listen and
// speak (the voice level while the user / the assistant speaks; data and data2 unless a setting picks others)
// and speaker (the name of the person talking, emphasis unless a setting picks another; Ground Control's
// colour for the person wins when Kiosk Satellite gives one, see speakerColour).

export const THEMES = {
  // HA-LCARS LCARS Picard I (ui-primary, ui-secondary, card-bottom, ui-tertiary); data = lcars-ice
  picard: { structure: '#9FA5BD', structure2: '#656B83', dark: '#30374A', emphasis: '#E7432A', data: '#88ccff', data2: '#ff9d6e', text: '#d3d3d3', alert: '#dd4444' },
  // HA-LCARS LCARS Classic
  classic: { structure: '#ffe399', structure2: '#5588ff', dark: '#666688', emphasis: '#ff2200', data: '#88ccff', data2: '#ffcc66', text: '#f5f6fa', alert: '#dd4444' },
  // HA-LCARS LCARS TNG
  tng: { structure: '#f5deb3', structure2: '#ffcc66', dark: '#444a77', emphasis: '#cc99cc', data: '#88ccff', data2: '#ff9966', text: '#f5f6fa', alert: '#dd4444' },
  // LCARS Picard [LCARdS Blue Accent], as the LCARdS bridge resolves it (data2 = the theme accent)
  picardBlue: { structure: '#9ea5ba', structure2: '#6d748c', dark: '#6d748c', emphasis: '#37a6d1', data: '#93e1ff', data2: '#37a6d1', text: '#dfe1e8', alert: '#dd4444' },
  // LCARdS green-alert defaults
  lcards: { structure: '#ff6753', structure2: '#ff977b', dark: '#2f3749', emphasis: '#ffb399', data: '#9ea5ba', data2: '#ff977b', text: '#dfe1e8', alert: '#dd4444' },
};

const ALERT_TINT = { red: [0, 0.85], yellow: [45, 0.8], blue: [220, 0.8] };
// Rough stand-in for LCARdS's HSL alert transform (the plugin gets real colours from LCARdS).
export function tint(hex, [hue, k]) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let s = mx === mn ? 0 : (l > 0.5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn));
  s = Math.min(1, s * 1.4 + 0.25);
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((hue / 60) % 2) - 1)), m = l - c / 2;
  const [R, G, B] = hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x];
  const mix = (a, bb) => Math.round((a * (1 - k) + bb * k) * 255);
  return '#' + [mix(r, R + m), mix(g, G + m), mix(b, B + m)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
// LCARdS gray and black alerts (alertModeTransform.js): no colour; black also darkens, dark colours most.
export function grey(hex, black) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  let l = (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
  if (black) { l *= 0.7; if (l < 0.69) l *= 0.6; }
  const v = Math.round(l * 255).toString(16).padStart(2, '0');
  return '#' + v + v + v;
}
export function palette(theme, alert) {
  const p = { ...THEMES[theme] };
  const shift = alert === 'gray' || alert === 'black' ? (hex) => grey(hex, alert === 'black') : alert ? (hex) => tint(hex, ALERT_TINT[alert]) : null;
  if (shift) for (const k of ['structure', 'structure2', 'dark', 'emphasis', 'data', 'data2']) p[k] = shift(p[k]);
  p.listen = p.data; p.speak = p.data2; p.speaker = p.emphasis;
  return p;
}

// The plugin's colour settings (SkinConfig.COLOURS in Java): setting key, title, role.
export const COLOURS = [
  ['color_frame', 'Frame', 'structure'], ['color_frame2', 'Frame 2', 'structure2'], ['color_inactive', 'Inactive', 'dark'],
  ['color_accent', 'Accent', 'emphasis'], ['color_readings', 'Readings', 'data'], ['color_readings2', 'Readings 2', 'data2'],
  ['color_text', 'Text', 'text'], ['color_alert', 'Alert', 'alert'],
  ['color_listen', 'Voice level: you', 'listen'], ['color_speak', 'Voice level: assistant', 'speak'],
  ['color_speaker', 'Who is talking', 'speaker'],
];
// The colour of the speaker's name: Ground Control's colour for the person when there is one, else the speaker role.
export const speakerColour = (s, p) => s.speakerColor || p.speaker;
// Apply colour settings ({ key: 'From dashboard' | a title of the first eight | 'Custom', key_custom: '#rrggbb' })
// over a dashboard palette, as SkinConfig.colours does: a dashboard name takes that dashboard colour.
export function applyColours(dash, settings = {}) {
  const out = { ...dash };
  for (const [key, , role] of COLOURS) {
    const v = settings[key];
    if (v === 'Custom') { const h = settings[key + '_custom']; if (/^#[0-9a-f]{6}$/i.test(h ?? '')) out[role] = h.toLowerCase(); continue; }
    const named = COLOURS.slice(0, 8).find(([, title]) => title === v);
    if (named) out[role] = dash[named[2]];
  }
  return out;
}
export function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
// mix two hex colours (t 0..1)
export function lerp(a, b, t) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return '#' + [16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('');
}

// deterministic noise: same output for the same inputs in JS and Java
export function hash(i) { let x = (i | 0) * 374761393; x = (x ^ (x >>> 13)) * 1274126177; return ((x ^ (x >>> 16)) >>> 0) / 4294967295; }

export const K = {
  rect(c, x, y, w, h, col) { if (w <= 0 || h <= 0) return; c.fillStyle = col; c.fillRect(x, y, w, h); },
  pill(c, x, y, w, h, col, L = true, R = true) {
    const r = Math.min(h / 2, L && R ? w / 2 : w); c.fillStyle = col; c.beginPath();
    c.moveTo(x + (L ? r : 0), y); c.lineTo(x + w - (R ? r : 0), y);
    if (R) c.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); else c.lineTo(x + w, y + h);
    c.lineTo(x + (L ? r : 0), y + h);
    if (L) c.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); else c.lineTo(x, y);
    c.closePath(); c.fill();
  },
  line(c, x1, y1, x2, y2, col, w = 2) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); },
  ring(c, x, y, r, col, w = 2) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); },
  dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); },
  text(c, s, x, y, size, col, align = 'left', weight = 400, maxW) {
    c.font = `${weight} ${size}px Antonio`;
    if (maxW && c.measureText(s).width > maxW) { size *= maxW / c.measureText(s).width; c.font = `${weight} ${size}px Antonio`; }
    c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y);
  },
  tri(c, x, y, s, col, down = false) { c.fillStyle = col; c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + s, y); c.lineTo(x, y + (down ? s : -s)); c.closePath(); c.fill(); },
  // corner bracket [ ] around a box (Picard scan frames)
  brackets(c, x, y, w, h, col, arm = 14, lw = 3) {
    c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
    c.moveTo(x + arm, y); c.lineTo(x, y); c.lineTo(x, y + h); c.lineTo(x + arm, y + h);
    c.moveTo(x + w - arm, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h); c.lineTo(x + w - arm, y + h); c.stroke();
  },
  grid(c, x, y, w, h, nx, ny, col, lw = 1) {
    c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
    for (let i = 0; i <= nx; i++) { c.moveTo(x + (i * w) / nx, y); c.lineTo(x + (i * w) / nx, y + h); }
    for (let j = 0; j <= ny; j++) { c.moveTo(x, y + (j * h) / ny); c.lineTo(x + w, y + (j * h) / ny); }
    c.stroke();
  },
};

// Structure shapes for frames.
// elbow: vertical arm (width aw, length al) into horizontal arm (height bh, length bl); outer radius ro,
// inner radius ri (uniform bend by default). dir: tl, bl, tr, br (which corner the bend sits in).
K.elbow = function (c, x, y, aw, al, bh, bl, ro, col, dir = 'tl', ri) {
  ri = ri ?? Math.max(4, ro - Math.min(aw, bh));
  c.save(); c.translate(x, y); c.scale(dir.includes('r') ? -1 : 1, dir.includes('b') ? -1 : 1);
  c.fillStyle = col; c.beginPath();
  c.moveTo(0, al); c.lineTo(0, ro); c.arc(ro, ro, ro, Math.PI, Math.PI * 1.5); c.lineTo(bl, 0); c.lineTo(bl, bh);
  c.lineTo(aw + ri, bh); c.arc(aw + ri, bh + ri, ri, Math.PI * 1.5, Math.PI, true); c.lineTo(aw, al); c.closePath(); c.fill(); c.restore();
};
// thin open sweep: a stroked quarter round joining a vertical run (h) and a horizontal run (w)
K.sweep = function (c, x, y, w, h, r, col, lw = 2, dir = 'tl') {
  c.save(); c.translate(x, y); c.scale(dir.includes('r') ? -1 : 1, dir.includes('b') ? -1 : 1);
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(0, h); c.lineTo(0, r); c.arc(r, r, r, Math.PI, Math.PI * 1.5); c.lineTo(w, 0); c.stroke(); c.restore();
};
// Number cascade, as the data grid's cascade-color: the digits stay put and each row's colour
// cycles start (long dwell) -> mid (snap) -> end, ping-pong, on the default per-row timing.
// cols: [start, mid, end] colours; speed multiplies the timing (processing runs it faster).
const CASCADE_ROWS = [[3, 0.1], [3, 0.2], [4, 0.3], [4, 0.4], [4, 0.5], [2, 0.6], [2, 0.7], [2, 0.8]];
export function cascadeColor(t, row, cols) {
  const [dur, delay] = CASCADE_ROWS[row % 8];
  let u = Math.max(0, t - delay) / dur % 2; if (u > 1) u = 2 - u;
  return u < 0.75 ? cols[0] : u < 0.8 ? lerp(cols[0], cols[1], (u - 0.75) / 0.05) : u < 0.9 ? cols[1]
    : u < 0.95 ? lerp(cols[1], cols[2], (u - 0.9) / 0.05) : cols[2];
}
// font size whose capital letters are capH tall (a title as tall as the bar beside it)
K.capSize = function (c, capH, weight = 400) {
  c.font = `${weight} 100px Antonio`; return (capH * 100) / c.measureText('H').actualBoundingBoxAscent;
};
// data on black, never boxed: columns of right-aligned groups of 2 to 6 digits, as many as fit.
// A big cascade breaks into blocks (as in the references): a gap column every ~12 columns,
// a gap row every 7 rows, both spread evenly.
K.cascade = function (c, x, y, w, h, t, cols, size = 13, speed = 1) {
  const lh = size * 1.2, rows = Math.floor(h / lh);
  const blocksR = rows > 9 ? Math.ceil((rows + 1) / 8) : 1, perR = Math.floor((rows - (blocksR - 1)) / blocksR);
  const n0 = Math.max(1, Math.round(w / (size * 3.2))), blocksC = n0 > 14 ? Math.ceil((n0 + 1) / 13) : 1;
  const n = n0 - (blocksC - 1), perC = Math.ceil(n / blocksC), cw = w / n0;
  const most = Math.max(2, Math.floor((cw - 6) / (size * 0.5)));
  for (let r = 0, rr = 0; r < rows; r++) {
    if (blocksR > 1 && r % (perR + 1) === perR) continue; // gap row
    if (blocksR > 1 && Math.floor(r / (perR + 1)) >= blocksR) break;
    const col = cascadeColor(t * speed, rr, cols);
    for (let k = 0; k < n; k++) {
      const slotK = k + Math.floor(k / perC); // skip a column between blocks
      const len = Math.min(most, 2 + Math.floor(hash(k * 7 + 3) * 3 + hash(r * 13 + k) * 2));
      const v = String(Math.floor(hash(r * 31 + k * 17 + 5) * 1e6)).padStart(6, '0').slice(0, len);
      K.text(c, v, x + (slotK + 1) * cw - 4, y + (r + 1) * lh, size, col, 'right');
    }
    rr++;
  }
};
