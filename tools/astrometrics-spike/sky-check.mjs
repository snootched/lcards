// Spike: sample sun/moon positions for the ephem comparison (sky-check.py)
import { sunPosition, moonPosition } from './lib/sky.js';
let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const rows = [];
for (let i = 0; i < 400; i++) {
  const t = Date.UTC(2020, 0, 1) + rnd() * 12 * 365.25 * 86400000;
  const lat = rnd() * 130 - 65, lon = rnd() * 360 - 180;
  rows.push({ t, lat, lon, sun: sunPosition(new Date(t), lat, lon), moon: moonPosition(new Date(t), lat, lon) });
}
console.log(JSON.stringify(rows));
