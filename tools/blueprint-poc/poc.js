import { initVectortracer } from './vendor/vectortracer-init.js';

const MAX_DIMENSION = 900; // downscale source images for responsive iteration

const el = {
  fileInput: document.getElementById('file-input'),
  urlInput: document.getElementById('url-input'),
  loadUrlBtn: document.getElementById('load-url-btn'),
  generateBtn: document.getElementById('generate-btn'),
  downloadBtn: document.getElementById('download-btn'),
  status: document.getElementById('status'),
  sourceCanvas: document.getElementById('source-canvas'),
  maskCanvas: document.getElementById('mask-canvas'),
  previewSvg: document.getElementById('preview-svg'),
  detailToggle: document.getElementById('detail-toggle'),
};

const sliders = {};
for (const s of document.querySelectorAll('input[type="range"][data-param]')) {
  sliders[s.dataset.param] = s;
  const out = document.querySelector(`output[for="${s.id}"]`);
  const sync = () => { if (out) out.textContent = s.value; };
  s.addEventListener('input', sync);
  sync();
}

let sourceImageBitmap = null;
let lastResult = null; // { outlineSvg, detailSvg, w, h }

function setStatus(msg) {
  el.status.textContent = msg;
}

async function loadImage(source) {
  sourceImageBitmap = await createImageBitmap(source);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(sourceImageBitmap.width, sourceImageBitmap.height));
  const w = Math.round(sourceImageBitmap.width * scale);
  const h = Math.round(sourceImageBitmap.height * scale);
  for (const canvas of [el.sourceCanvas, el.maskCanvas]) {
    canvas.width = w;
    canvas.height = h;
  }
  el.sourceCanvas.getContext('2d').drawImage(sourceImageBitmap, 0, 0, w, h);
  setStatus(`Loaded image: ${sourceImageBitmap.width}x${sourceImageBitmap.height} -> processing at ${w}x${h}`);
}

el.fileInput.addEventListener('change', async () => {
  const file = el.fileInput.files[0];
  if (file) await loadImage(file);
});

el.loadUrlBtn.addEventListener('click', async () => {
  const url = el.urlInput.value.trim();
  if (!url) return;
  setStatus('Fetching image from URL...');
  try {
    const resp = await fetch(url, { mode: 'cors' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const blob = await resp.blob();
    await loadImage(blob);
  } catch (err) {
    setStatus(`Failed to load from URL (likely CORS-blocked — download it and use "Source image (file)" instead): ${err.message}`);
  }
});

// ---- Silhouette pipeline: background-color distance, not per-pixel edge
// detection. Edge detection on a raw photo faithfully reproduces every bit
// of photographic noise/texture as jagged boundary wobble ("squiggles").
// Distance-from-sampled-background-color + blur-smoothing + largest-
// connected-component gives a single clean closed contour by construction.

function sampleBackgroundColor(data, w, h) {
  const patch = 6;
  let r = 0, g = 0, b = 0, n = 0;
  const corners = [
    [0, 0, 1, 1], [w - patch, 0, 1, 1], [0, h - patch, 1, 1], [w - patch, h - patch, 1, 1],
  ];
  for (const [cx, cy] of corners) {
    for (let dy = 0; dy < patch; dy++) {
      for (let dx = 0; dx < patch; dx++) {
        const x = Math.min(w - 1, cx + dx);
        const y = Math.min(h - 1, cy + dy);
        const o = (y * w + x) * 4;
        r += data[o]; g += data[o + 1]; b += data[o + 2]; n++;
      }
    }
  }
  return { r: r / n, g: g / n, b: b / n };
}

function foregroundMask(data, w, h, bg, tolerance) {
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    const dr = data[o] - bg.r, dg = data[o + 1] - bg.g, db = data[o + 2] - bg.b;
    mask[i] = Math.sqrt(dr * dr + dg * dg + db * db) > tolerance ? 1 : 0;
  }
  return mask;
}

function boxBlur(values, w, h, radius) {
  if (radius <= 0) return Float32Array.from(values);
  const size = radius * 2 + 1;
  const tmp = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) sum += values[y * w + Math.min(w - 1, Math.max(0, x + k))];
      tmp[y * w + x] = sum / size;
    }
  }
  const out = new Float32Array(w * h);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) sum += tmp[Math.min(h - 1, Math.max(0, y + k)) * w + x];
      out[y * w + x] = sum / size;
    }
  }
  return out;
}

function largestConnectedComponent(mask, w, h) {
  const visited = new Uint8Array(w * h);
  let best = null, bestSize = 0;
  const stack = [];
  for (let start = 0; start < w * h; start++) {
    if (mask[start] !== 1 || visited[start]) continue;
    stack.length = 0;
    stack.push(start);
    visited[start] = 1;
    const component = [start];
    while (stack.length) {
      const idx = stack.pop();
      const x = idx % w, y = (idx / w) | 0;
      if (x > 0 && mask[idx - 1] === 1 && !visited[idx - 1]) { visited[idx - 1] = 1; stack.push(idx - 1); component.push(idx - 1); }
      if (x < w - 1 && mask[idx + 1] === 1 && !visited[idx + 1]) { visited[idx + 1] = 1; stack.push(idx + 1); component.push(idx + 1); }
      if (y > 0 && mask[idx - w] === 1 && !visited[idx - w]) { visited[idx - w] = 1; stack.push(idx - w); component.push(idx - w); }
      if (y < h - 1 && mask[idx + w] === 1 && !visited[idx + w]) { visited[idx + w] = 1; stack.push(idx + w); component.push(idx + w); }
    }
    if (component.length > bestSize) { bestSize = component.length; best = component; }
  }
  const out = new Uint8Array(w * h);
  if (best) for (const idx of best) out[idx] = 1;
  return out;
}

// Discards every connected blob below minSize pixels. Plain per-pixel edge
// thresholding lets through hundreds of tiny noise-sized loops (paint
// texture, compression artifacts) alongside real panel-line detail; this
// targets exactly the "isolated squiggle" failure mode without blurring
// away genuine fine lines the way a larger pre-blur radius would.
function filterSmallComponents(mask, w, h, minSize) {
  const visited = new Uint8Array(w * h);
  const out = new Uint8Array(w * h);
  const stack = [];
  for (let start = 0; start < w * h; start++) {
    if (mask[start] !== 1 || visited[start]) continue;
    stack.length = 0;
    stack.push(start);
    visited[start] = 1;
    const component = [start];
    while (stack.length) {
      const idx = stack.pop();
      const x = idx % w, y = (idx / w) | 0;
      if (x > 0 && mask[idx - 1] === 1 && !visited[idx - 1]) { visited[idx - 1] = 1; stack.push(idx - 1); component.push(idx - 1); }
      if (x < w - 1 && mask[idx + 1] === 1 && !visited[idx + 1]) { visited[idx + 1] = 1; stack.push(idx + 1); component.push(idx + 1); }
      if (y > 0 && mask[idx - w] === 1 && !visited[idx - w]) { visited[idx - w] = 1; stack.push(idx - w); component.push(idx - w); }
      if (y < h - 1 && mask[idx + w] === 1 && !visited[idx + w]) { visited[idx + w] = 1; stack.push(idx + w); component.push(idx + w); }
    }
    if (component.length >= minSize) {
      for (const idx of component) out[idx] = 1;
    }
  }
  return out;
}

function maskToImageData(mask, w, h) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const v = mask[i] ? 0 : 255; // black = foreground, matches BinaryImageConverter polarity
    const o = i * 4;
    data[o] = data[o + 1] = data[o + 2] = v;
    data[o + 3] = 255;
  }
  // Must be a real ImageData (not a {data,width,height} shape) - canvas
  // putImageData() checks the instance type; BinaryImageConverter duck-types
  // off the same properties so this works for both call sites.
  return new ImageData(data, w, h);
}

function buildSilhouetteMask(sourceData, w, h, { tolerance, smoothRadius }) {
  const bg = sampleBackgroundColor(sourceData, w, h);
  const rawMask = foregroundMask(sourceData, w, h, bg, tolerance);
  const blurred = boxBlur(rawMask, w, h, smoothRadius);
  const resmoothed = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) resmoothed[i] = blurred[i] >= 0.5 ? 1 : 0;
  return largestConnectedComponent(resmoothed, w, h);
}

function detectInternalDetail(sourceData, w, h, silhouetteMask, threshold) {
  // Slight pre-blur suppresses fine photographic noise/texture so only
  // more substantial contrast transitions (actual panel lines/seams, if
  // present) survive - not an attempt to invent detail that isn't there.
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    gray[i] = 0.299 * sourceData[o] + 0.587 * sourceData[o + 1] + 0.114 * sourceData[o + 2];
  }
  const smoothed = boxBlur(gray, w, h, 1);
  const gxK = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
  const gyK = [-1, -2, -1, 0, 0, 0, 1, 2, 1];
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (!silhouetteMask[idx]) continue; // ignore everything outside the hull entirely
      let gx = 0, gy = 0, k = 0;
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          const xx = Math.min(w - 1, Math.max(0, x + i));
          const yy = Math.min(h - 1, Math.max(0, y + j));
          const v = smoothed[yy * w + xx];
          gx += v * gxK[k]; gy += v * gyK[k]; k++;
        }
      }
      mask[idx] = Math.sqrt(gx * gx + gy * gy) > threshold ? 1 : 0;
    }
  }
  return mask;
}

async function traceMask(bg, mask, w, h, traceParams) {
  const imageData = maskToImageData(mask, w, h);
  const converter = new bg.BinaryImageConverter(imageData, traceParams, { invert: false, pathFill: 'none' });
  converter.init();
  let ticks = 0;
  while (!converter.tick()) {
    ticks++;
    if (ticks > 20000) throw new Error('Tracer did not converge');
  }
  const svg = converter.getResult();
  converter.free();
  return svg;
}

function renderPreview() {
  if (!lastResult) return;
  const { outlineSvg, detailSvg, w, h } = lastResult;
  const showDetail = el.detailToggle.checked;
  const fullSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <g id="lcards-traced-outline" fill="none" stroke="currentColor" stroke-width="2">
    ${outlineSvg}
  </g>
  <g id="lcards-traced-detail" fill="none" stroke="currentColor" stroke-width="1" stroke-opacity="0.6" style="display:${showDetail ? 'inline' : 'none'}">
    ${detailSvg || ''}
  </g>
</svg>`;
  el.previewSvg.innerHTML = fullSvg;
  el.downloadBtn.dataset.svg = fullSvg;
  el.downloadBtn.disabled = false;
}

el.detailToggle.addEventListener('change', renderPreview);

el.generateBtn.addEventListener('click', async () => {
  if (!sourceImageBitmap) {
    setStatus('Load an image first.');
    return;
  }
  el.generateBtn.disabled = true;
  try {
    setStatus('Initializing tracer (WASM)...');
    const bg = await initVectortracer();

    const w = el.sourceCanvas.width;
    const h = el.sourceCanvas.height;
    const ctx = el.sourceCanvas.getContext('2d');
    ctx.drawImage(sourceImageBitmap, 0, 0, w, h);
    const sourceData = ctx.getImageData(0, 0, w, h).data;

    setStatus('Segmenting silhouette...');
    const silhouetteMask = buildSilhouetteMask(sourceData, w, h, {
      tolerance: Number(sliders.bgTolerance.value),
      smoothRadius: Number(sliders.smoothRadius.value),
    });
    el.maskCanvas.getContext('2d').putImageData(maskToImageData(silhouetteMask, w, h), 0, 0);

    const traceParams = {
      mode: 'spline',
      cornerThreshold: Number(sliders.cornerThreshold.value),
      filterSpeckle: Number(sliders.filterSpeckle.value),
      pathPrecision: Number(sliders.pathPrecision.value),
    };

    setStatus('Tracing outer hull...');
    const outlineSvg = await traceMask(bg, silhouetteMask, w, h, traceParams);

    let detailSvg = '';
    if (el.detailToggle.checked) {
      setStatus('Detecting internal detail...');
      const rawDetailMask = detectInternalDetail(sourceData, w, h, silhouetteMask, Number(sliders.detailThreshold.value));
      const detailMask = filterSmallComponents(rawDetailMask, w, h, Number(sliders.minFeatureSize.value));
      setStatus('Tracing internal detail...');
      detailSvg = await traceMask(bg, detailMask, w, h, traceParams);
    }

    lastResult = { outlineSvg, detailSvg, w, h };
    renderPreview();
    setStatus('Done.');
  } catch (err) {
    console.error(err);
    setStatus(`Error: ${err.message}`);
  } finally {
    el.generateBtn.disabled = false;
  }
});

el.downloadBtn.addEventListener('click', () => {
  const svg = el.downloadBtn.dataset.svg;
  if (!svg) return;
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lcards-blueprint-poc.svg';
  a.click();
  URL.revokeObjectURL(url);
});
