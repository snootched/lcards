/**
 * `type: sphere`: a planet or globe. A grid of latitude and longitude lines
 * (`line_spacing_deg`, or `lat_step` / `lon_step` degrees) over a solid body
 * that writes depth, so lines and labels behind it are hidden. `image` puts
 * the user's own texture on the body instead of `fill.color`. `spin` turns it
 * (degrees per second, positive is prograde: the front moves east); `latlon`
 * points on it follow. `body: <name>` turns it as the real body is at the
 * scene clock's date instead (pole and prime meridian). `deform` warps body
 * and lines as on a grid sphere.
 *
 * @module core/astrometrics/objects/sphere
 */
import { Group, Mesh, MeshBasicMaterial, SphereGeometry, SRGBColorSpace } from 'three';
import { gridFace } from '../grid-mesh-material.js';
import { sphereGeometry } from '../surface.js';
import { built, num, gridLook, scanTicker, combineTicks, fillFor, bodyTurn, sub, DEFAULT_COLORS } from './common.js';
import { deformTicker } from './grid.js';
import { sunDirection } from '../ephemeris.js';
import { usesPlanetLook } from '../names.js';

const DEG = Math.PI / 180;

/**
 * @param {any} cfg
 * @param {import('./common.js').BuildContext} ctx
 * @returns {import('./common.js').BuiltObject}
 */
export function buildSphere(cfg, ctx) {
  const node = new Group();
  node.name = `sphere:${cfg.id ?? ''}`;
  const R = Math.max(1e-3, num(cfg.radius, 10));
  const out = built(cfg, node, { radius: R, occludes: cfg.occlude !== false });
  const step = num(cfg.line_spacing_deg, 15);
  const latStep = Math.max(1, num(cfg.lat_step, step));
  const lonStep = Math.max(1, num(cfg.lon_step, step));
  const deforming = Array.isArray(cfg.deform) && cfg.deform.length > 0;
  // lon lines must close round: a whole number of steps
  const lonN = Math.max(1, Math.round(360 / lonStep));
  const look = gridLook(cfg, ctx, { cell: [(2 * Math.PI * R) / lonN, R * latStep * DEG], back: 0 });
  const face = gridFace(sphereGeometry({ radius: R, detail: deforming ? 2 : 1 }), look);
  node.add(face);
  out.gridFaces.push(face);

  const fill = sub(cfg.fill);
  const map = typeof cfg.image === 'string' ? { src: cfg.image } : sub(cfg.image);
  const baseColor = ctx.color(fill.color, DEFAULT_COLORS.fill);
  // fill.effect paints the body (over the fill colour) and still writes depth
  const effect = fillFor(cfg, ctx, { radius: R, base: [baseColor[0], baseColor[1], baseColor[2], num(fill.opacity, 0.85) * (baseColor[3] ?? 1)], solid: true });
  /** @type {import('three').Material} */
  let bodyMat;
  // the planet look (the layers chunk): day and night from the Sun's real direction, a map for
  // the night side, an atmosphere. Lighting needs a body: the Sun's direction is that body's.
  const planet = usesPlanetLook(cfg) && ctx.layers ? true : false;
  const atmo = cfg.atmosphere === true ? {} : cfg.atmosphere && typeof cfg.atmosphere === 'object' ? cfg.atmosphere : null;
  const night = sub(cfg.night);
  const lit = planet && cfg.lighting === 'sun' && !!sunDirection(String(cfg.body ?? ''), 0);
  const atmoColor = atmo ? ctx.color(atmo.color, 'theme:colors.ui.tertiary') : null;
  const intensity = atmo ? Math.min(2, Math.max(0, num(atmo.intensity, 1))) : 0;
  /** How strong the air at the limb is on the body itself, for an atmosphere of this intensity */
  const rimOf = (/** @type {number} */ i) => 0.45 * i;
  // layers: pictures over the map, drawn by one material with the body (the layers chunk)
  const layered = ((Array.isArray(cfg.layers) && cfg.layers.length) || planet) && ctx.layers
    ? ctx.layers.sphereLayers(cfg, ctx, {
      // (shared by every pass; the body is added below and turned with it)
      geometry: new SphereGeometry(R * 0.995, 64, 32),
      base: effect ? null : { map: map.src ? ctx.loadTexture(String(map.src)) : null, color: baseColor, opacity: map.src ? num(map.opacity, 1) : num(fill.opacity, 0.85) },
      look: planet ? {
        lighting: lit,
        shade: Math.min(1, Math.max(0, num(night.shade, 0.75))),
        // (half the soft edge's width in degrees, as the sine the shader compares with)
        terminator: Math.max(1e-3, Math.sin(Math.min(90, Math.max(0, num(night.terminator, 6))) * 0.5 * DEG)),
        night: typeof night.image === 'string' && night.image !== '' && !effect ? ctx.loadTexture(night.image) : null,
        rim: atmoColor ? [atmoColor[0], atmoColor[1], atmoColor[2], rimOf(intensity)] : null
      } : null
    })
    : null;
  const shell = atmo && atmoColor && ctx.layers
    ? ctx.layers.atmosphereShell({ radius: R, thickness: Math.min(0.5, Math.max(0.005, num(atmo.thickness, 0.04))), color: atmoColor, intensity, lighting: lit })
    : null;
  if (effect) bodyMat = effect.material;
  else if (layered) bodyMat = /** @type {any} */ (layered.meshes[0]).material;
  else {
    const fillMat = new MeshBasicMaterial({ transparent: true, depthWrite: true });
    if (map.src) {
      fillMat.map = ctx.loadTexture(String(map.src));
      if (fillMat.map) fillMat.map.colorSpace = SRGBColorSpace;
      fillMat.opacity = num(map.opacity, 1);
    } else {
      fillMat.color.setRGB(baseColor[0], baseColor[1], baseColor[2], SRGBColorSpace);
      fillMat.opacity = num(fill.opacity, 0.85) * (baseColor[3] ?? 1);
    }
    bodyMat = fillMat;
  }
  // Just inside the grid, so the near lines pass the depth test
  const body = new Mesh(layered ? /** @type {any} */ (layered.meshes[0]).geometry : new SphereGeometry(R * 0.995, 64, 32), bodyMat);
  // three's sphere has u = 0 at -x; turn it so the texture's centre faces +z (lon 0)
  body.rotation.y = -Math.PI / 2;
  body.renderOrder = 0;
  node.add(body);
  out.pickMeshes.push(body);
  // the body's own sphere is turned: deform it in the node's frame
  body.geometry.rotateY(body.rotation.y);
  body.rotation.y = 0;
  // the passes of layers alone (over an animated fill, or layers past eight) share the body's geometry
  const over = layered ? layered.meshes.slice(effect ? 0 : 1) : [];
  for (const m of over) node.add(m);
  if (shell) node.add(shell.mesh);
  if (layered || shell) {
    if (layered) out.layers = layered;
    out.live = (key, value) => {
      if (key === 'atmosphere.intensity') {
        const i = typeof value === 'number' && Number.isFinite(value) ? Math.min(2, Math.max(0, value)) : intensity;
        shell?.setIntensity(i);
        layered?.setRim(rimOf(i));
        ctx.requestFrame();
        return true;
      }
      return layered ? layered.live(key, value ?? null) : false;
    };
    out.dispose = () => { layered?.dispose(); shell?.dispose(); };
  }
  // A mapped or painted body is the realistic part, the lines the diagram's; in the diagram look a
  // plain body (the fill colour, sharing the body's geometry) stands in for the map (looks.js)
  if (effect || map.src || layered) {
    const plainMat = new MeshBasicMaterial({ transparent: true, depthWrite: true });
    plainMat.color.setRGB(baseColor[0], baseColor[1], baseColor[2], SRGBColorSpace);
    plainMat.opacity = num(fill.opacity, 0.85) * (baseColor[3] ?? 1);
    const plain = new Mesh(body.geometry, plainMat);
    plain.renderOrder = 0;
    plain.visible = false;
    node.add(plain);
    /** @type {import('three').Object3D[]} */
    const diagramOnly = [plain];
    // The diagram look draws the planet as a wire globe. With its grid hidden over the
    // map (`line_width: 0`), the plain body alone would be a dark ball: give the diagram
    // look its own globe at the default width (mixed keeps the map without lines)
    if (!(num(cfg.line_width, 1) > 0)) {
      const wire = gridFace(/** @type {any} */ (face.children[0]).geometry, { ...look, widthMinor: 1, widthMajor: Math.max(look.widthMajor ?? 0, 1.5) });
      wire.visible = false;
      node.add(wire);
      out.gridFaces.push(wire);
      diagramOnly.push(wire);
    }
    out.lookParts = { diagram: [face], realistic: [body, ...over, ...(shell ? [shell.mesh] : [])], diagramOnly };
  }
  const geos = [/** @type {any} */ (face.children[0]).geometry, body.geometry];
  out.tick = combineTicks(deformTicker(cfg, 'sphere', out, [-R, R], geos, []), scanTicker(cfg, ctx, out.gridFaces), effect?.tick, layered ? (dt) => layered.tick(dt) : null);
  bodyTurn(out);
  if (lit) {
    // the Sun's direction in the body's own frame, at the scene clock's date: the terminator is the real one
    const turn = out.onDate;
    out.onDate = (ms) => {
      turn?.(ms);
      const d = sunDirection(String(cfg.body), ms);
      if (!d) return;
      layered?.setSun(d);
      shell?.setSun(d);
    };
  }
  return out;
}
