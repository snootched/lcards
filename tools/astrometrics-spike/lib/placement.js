/**
 * Spike: named points (the placement system). A point is declared once and
 * referenced by name from labels, markers, path ends and camera targets.
 *   { xyz: [x, y, z] }                         scene units
 *   { polar: [r, deg], y? }                    on the scene plane (deg clockwise from +z, like a bearing)
 *   { latlon: [lat, lon], on: 'objectId', alt? } on a sphere object; follows its spin
 *   { altaz: [azimuth, altitude], on: 'domeId' } on a sky dome (azimuth clockwise from north = -z)
 *   { at: 'otherPoint', offset: [x, y, z] }    relative to another point
 * Resolution is per frame (cheap: a matrix multiply) so points on moving or
 * spinning objects follow them.
 */
import { Vector3 } from 'three';

const DEG = Math.PI / 180;

export class Placements {
  /** @param {Record<string, any>} defs @param {Record<string, import('three').Object3D & { userData: any }>} objects */
  constructor(defs, objects) {
    this.defs = defs;
    this.objects = objects;
    /** @type {Map<string, Vector3>} */
    this.cache = new Map();
  }

  /** World position of a named point (resolved once per frame) */
  get(name, seen = new Set()) {
    const hit = this.cache.get(name);
    if (hit) return hit;
    const d = this.defs[name];
    if (!d || seen.has(name)) return null;
    seen.add(name);
    const v = new Vector3();
    if (d.xyz) v.fromArray(d.xyz);
    else if (d.polar) {
      const [r, deg] = d.polar;
      v.set(r * Math.sin(deg * DEG), d.y ?? 0, r * Math.cos(deg * DEG));
    } else if (d.latlon) {
      const obj = this.objects[d.on];
      const R = (obj?.userData.radius ?? 1) + (d.alt ?? 0);
      const [lat, lon] = d.latlon;
      v.set(R * Math.cos(lat * DEG) * Math.sin(lon * DEG), R * Math.sin(lat * DEG), R * Math.cos(lat * DEG) * Math.cos(lon * DEG));
      if (obj) v.applyMatrix4(obj.matrixWorld);
    } else if (d.altaz) {
      const obj = this.objects[d.on];
      const R = (obj?.userData.radius ?? 1) + (d.alt ?? 0);
      const [az, al] = d.altaz;
      // North is -z, east +x (seen from above, clockwise)
      v.set(R * Math.cos(al * DEG) * Math.sin(az * DEG), R * Math.sin(al * DEG), -R * Math.cos(al * DEG) * Math.cos(az * DEG));
      if (obj) v.applyMatrix4(obj.matrixWorld);
    } else if (d.at) {
      const base = this.get(d.at, seen);
      if (base) v.copy(base);
      if (d.offset) v.add(new Vector3().fromArray(d.offset));
    }
    this.cache.set(name, v);
    return v;
  }

  /** Call once per frame before reading points */
  invalidate() { this.cache.clear(); }
}
