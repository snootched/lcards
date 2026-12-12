const MAX_DIMENSION = 960;

const el = {
  fileInput: document.getElementById('file-input'),
  generateBtn: document.getElementById('generate-btn'),
  downloadBtn: document.getElementById('download-btn'),
  status: document.getElementById('status'),
  sourceCanvas: document.getElementById('source-canvas'),
  overlayCanvas: document.getElementById('overlay-canvas'),
  anchorList: document.getElementById('anchor-list'),
};

const sliders = {};
for (const s of document.querySelectorAll('input[type="range"][data-param]')) {
  sliders[s.dataset.param] = s;
  const out = document.querySelector(`output[for="${s.id}"]`);
  const sync = () => { if (out) out.textContent = s.value; };
  s.addEventListener('input', sync);
  sync();
}

let sourceSvgText = null;
let sourceViewBox = null; // { x, y, w, h } in the SVG's own coordinate space
let W = 0, H = 0; // raster canvas dimensions

function setStatus(msg) {
  el.status.textContent = msg;
}

function parseViewBox(svgText) {
  const m = svgText.match(/viewBox\s*=\s*["']([\d.\-\s]+)["']/);
  if (m) {
    const [x, y, w, h] = m[1].trim().split(/\s+/).map(Number);
    return { x, y, w, h };
  }
  const wm = svgText.match(/\bwidth\s*=\s*["']([\d.]+)/);
  const hm = svgText.match(/\bheight\s*=\s*["']([\d.]+)/);
  return { x: 0, y: 0, w: wm ? Number(wm[1]) : 1000, h: hm ? Number(hm[1]) : 1000 };
}

el.fileInput.addEventListener('change', async () => {
  const file = el.fileInput.files[0];
  if (!file) return;
  sourceSvgText = await file.text();
  sourceViewBox = parseViewBox(sourceSvgText);

  const scale = Math.min(1, MAX_DIMENSION / Math.max(sourceViewBox.w, sourceViewBox.h));
  W = Math.round(sourceViewBox.w * scale);
  H = Math.round(sourceViewBox.h * scale);
  el.sourceCanvas.width = W;
  el.sourceCanvas.height = H;
  el.overlayCanvas.width = W;
  el.overlayCanvas.height = H;

  const blob = new Blob([sourceSvgText], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    const ctx = el.sourceCanvas.getContext('2d');
    ctx.fillStyle = '#000000'; // known solid backdrop - anything drawn over it is "foreground"
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(img, 0, 0, W, H);
    URL.revokeObjectURL(url);
    setStatus(`Loaded: viewBox ${sourceViewBox.w}x${sourceViewBox.h} -> raster ${W}x${H}`);
  };
  img.onerror = () => setStatus('Failed to rasterize SVG (malformed markup?).');
  img.src = url;
});

function buildMask(ctx) {
  const { data } = ctx.getImageData(0, 0, W, H);
  const mask = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const o = i * 4;
    // Backdrop is pure black; anything drawn (any channel lit, or non-zero
    // alpha content) counts as foreground. Threshold low since we control
    // the backdrop exactly - no photographic noise to guard against here.
    mask[i] = (data[o] > 12 || data[o + 1] > 12 || data[o + 2] > 12) ? 1 : 0;
  }
  return mask;
}

function columnRuns(mask, x) {
  const runs = [];
  let start = -1;
  for (let y = 0; y <= H; y++) {
    const fg = y < H && mask[y * W + x] === 1;
    if (fg && start === -1) start = y;
    if (!fg && start !== -1) { runs.push([start, y - 1]); start = -1; }
  }
  return runs;
}

function detectAnchors(mask) {
  let minX = W, maxX = -1, sumX = 0, sumY = 0, count = 0;
  const runsByX = [];
  for (let x = 0; x < W; x++) {
    const runs = columnRuns(mask, x);
    runsByX[x] = runs;
    if (runs.length) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      for (const [y0, y1] of runs) for (let y = y0; y <= y1; y++) { sumX += x; sumY += y; count++; }
    }
  }
  if (count === 0) return { anchors: [], bbox: null };
  const centroid = { x: sumX / count, y: sumY / count };

  const bow = { x: maxX, y: (runsByX[maxX][0][0] + runsByX[maxX][0][1]) / 2 };
  const stern = { x: minX, y: (runsByX[minX][0][0] + runsByX[minX][0][1]) / 2 };

  const twinXs = [];
  for (let x = minX; x <= maxX; x++) if (runsByX[x].length >= 2) twinXs.push(x);

  let lateralA = null, lateralB = null;
  if (twinXs.length) {
    const outerX = Math.abs(twinXs[0] - centroid.x) > Math.abs(twinXs[twinXs.length - 1] - centroid.x)
      ? twinXs[0] : twinXs[twinXs.length - 1];
    const sorted = [...runsByX[outerX]].sort((a, b) => a[0] - b[0]);
    lateralA = { x: outerX, y: (sorted[0][0] + sorted[0][1]) / 2 };
    lateralB = { x: outerX, y: (sorted[sorted.length - 1][0] + sorted[sorted.length - 1][1]) / 2 };
  }

  const raw = [
    { id: 'extremity_bow', ...bow },
    { id: 'extremity_stern', ...stern },
    lateralA && { id: 'lateral_a', ...lateralA },
    lateralB && { id: 'lateral_b', ...lateralB },
    { id: 'hull_center', ...centroid },
  ].filter(Boolean);

  // Drop near-duplicates (e.g. stern extremity coinciding with a nacelle tip
  // on designs where the nacelles are the aft-most structure).
  const anchors = [];
  for (const a of raw) {
    const dup = anchors.find((b) => Math.hypot(a.x - b.x, a.y - b.y) < 6);
    if (!dup) anchors.push(a);
  }
  return { anchors, bbox: { minX, maxX } };
}

function dilate(mask, radius) {
  const out = new Uint8Array(W * H);
  const r2 = radius * radius;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (mask[y * W + x]) { out[y * W + x] = 1; continue; }
      let hit = false;
      for (let dy = -radius; dy <= radius && !hit; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx * dx + dy * dy > r2) continue;
          const xx = x + dx, yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < W && yy < H && mask[yy * W + xx]) { hit = true; break; }
        }
      }
      out[y * W + x] = hit ? 1 : 0;
    }
  }
  return out;
}

// Moore-neighbor boundary tracing: walks the outer contour of a single blob
// pixel-by-pixel. Simpler than marching squares; produces a blocky polygon,
// which is fine here since this path is invisible (a shield-bubble
// animation target), not primary visible line art.
function traceBoundary(mask, startX, startY) {
  const dirs = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  const isFg = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x] === 1;
  const points = [];
  let cx = startX, cy = startY;
  let dir = 6;
  const first = `${cx},${cy}`;
  let iterations = 0;
  do {
    points.push([cx, cy]);
    let found = false;
    for (let i = 0; i < 8; i++) {
      const d = (dir + 6 + i) % 8;
      const [dx, dy] = dirs[d];
      if (isFg(cx + dx, cy + dy)) {
        cx += dx; cy += dy; dir = d; found = true; break;
      }
    }
    if (!found) break;
    iterations++;
  } while ((cx !== startX || cy !== startY) && iterations < W * H);
  return points;
}

function findStart(mask) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mask[y * W + x] === 1) return [x, y];
  return null;
}

function simplifyPolyline(points, tolerance) {
  // Cheap distance-based decimation (not full Douglas-Peucker) - drops
  // points closer than `tolerance` to the last kept point.
  if (points.length < 3) return points;
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [px, py] = out[out.length - 1];
    const [x, y] = points[i];
    if (Math.hypot(x - px, y - py) >= tolerance) out.push(points[i]);
  }
  return out;
}

function pointsToPathD(points, scaleX, scaleY, offX, offY) {
  if (!points.length) return '';
  const p = (x, y) => `${(x * scaleX + offX).toFixed(1)} ${(y * scaleY + offY).toFixed(1)}`;
  return `M${p(...points[0])} ` + points.slice(1).map((pt) => `L${p(...pt)}`).join(' ') + ' Z';
}

let lastResult = null;

el.generateBtn.addEventListener('click', () => {
  if (!sourceSvgText) { setStatus('Load an SVG first.'); return; }
  const srcCtx = el.sourceCanvas.getContext('2d');
  const mask = buildMask(srcCtx);

  setStatus('Detecting anchors...');
  const { anchors } = detectAnchors(mask);

  setStatus('Computing shield bubble...');
  const dilateRadius = Number(sliders.dilateRadius.value);
  const shieldMask = dilate(mask, dilateRadius);
  const start = findStart(shieldMask);
  let shieldPoints = [];
  if (start) {
    shieldPoints = traceBoundary(shieldMask, start[0], start[1]);
    shieldPoints = simplifyPolyline(shieldPoints, Number(sliders.simplify.value));
  }

  // Overlay preview
  const octx = el.overlayCanvas.getContext('2d');
  octx.clearRect(0, 0, W, H);
  octx.drawImage(el.sourceCanvas, 0, 0);
  if (shieldPoints.length) {
    octx.beginPath();
    octx.moveTo(shieldPoints[0][0], shieldPoints[0][1]);
    for (const [x, y] of shieldPoints.slice(1)) octx.lineTo(x, y);
    octx.closePath();
    octx.strokeStyle = '#6fd8ff';
    octx.lineWidth = 2;
    octx.globalAlpha = 0.85;
    octx.stroke();
    octx.globalAlpha = 1;
  }
  octx.fillStyle = '#ff9c4a';
  for (const a of anchors) {
    octx.beginPath();
    octx.arc(a.x, a.y, 5, 0, Math.PI * 2);
    octx.fill();
  }

  el.anchorList.innerHTML = anchors
    .map((a) => `<li><code>${a.id}</code> — raster(${a.x.toFixed(0)}, ${a.y.toFixed(0)})</li>`)
    .join('');

  const scaleX = sourceViewBox.w / W;
  const scaleY = sourceViewBox.h / H;
  lastResult = { anchors, shieldPoints, scaleX, scaleY };
  el.downloadBtn.disabled = false;
  setStatus(`Done: ${anchors.length} anchors, shield boundary ${shieldPoints.length} points.`);
});

el.downloadBtn.addEventListener('click', () => {
  if (!lastResult || !sourceSvgText) return;
  const { anchors, shieldPoints, scaleX, scaleY } = lastResult;
  const vb = sourceViewBox;

  const anchorMarkup = anchors
    .map((a) => {
      const cx = (a.x * scaleX + vb.x).toFixed(1);
      const cy = (a.y * scaleY + vb.y).toFixed(1);
      return `<circle id="${a.id}" cx="${cx}" cy="${cy}" r="${(Math.min(vb.w, vb.h) * 0.01).toFixed(1)}" fill="#0969da" opacity="1"/>\n` +
        `<text id="${a.id}_label" x="${cx}" y="${cy}" font-size="${(Math.min(vb.w, vb.h) * 0.02).toFixed(1)}" fill="#000" opacity="0">${a.id}</text>`;
    })
    .join('\n');

  const shieldD = pointsToPathD(shieldPoints, scaleX, scaleY, vb.x, vb.y);
  const shieldMarkup = shieldD
    ? `<path id="shield_bubble" d="${shieldD}" fill="none" stroke="none" opacity="0"/>`
    : '';

  const enhanced = sourceSvgText.replace(
    /<\/svg>\s*$/i,
    `\n<!-- enhancer-poc: generated anchors + invisible shield-bubble path -->\n${anchorMarkup}\n${shieldMarkup}\n</svg>`
  );

  const blob = new Blob([enhanced], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'enhanced.svg';
  a.click();
  URL.revokeObjectURL(url);
});
