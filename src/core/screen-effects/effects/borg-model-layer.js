/**
 * The Borg intro's model (`cube: model`, `src`): a glTF / GLB file in place of
 * the cube made in code, drawn with its own materials by three.js on the
 * page's shared renderer, into a canvas the size of the model's box over the
 * worker's canvas. The worker draws everything else, and the darkening behind
 * the model (`cubeStyle: 'model'`). A lazy chunk of its own (three.js and the
 * model loader), loaded only when the intro has a model.
 *
 * The parsed file is kept once loaded (`prepareBorgModel`), so the connection
 * overlay's warm-up can load it while Home Assistant is reachable and the
 * intro still has it when Home Assistant is not.
 *
 * Built-in models carry a `presentation` in their `model_assets` entry:
 *   style: 'tumble' (default: the cube's slow tumble) | 'portrait' (upright,
 *     facing the screen, a slow sway; for figures)
 *   rotation: [x, y, z] degrees, turning the file the right way up first
 *   frame: material names whose meshes are framed (default: the whole file);
 *     the rest may reach past the box and fades at its edges
 *   size: the framed part's largest extent (tumble) or height (portrait), in
 *     cube units (the code-made cube's edge is 2)
 *   offset: [x, y] cube units, moving the framed part in the box
 *   wiggle: [{ material, axis, anchor, tip, amplitude, waves, speed }] a part
 *     that moves in travelling waves, still at `anchor` and swinging most at
 *     `tip` (positions along `axis` in the mesh's own units); `material` may
 *     list several names, which then move as one (a spine and its core);
 *     `from`, a position along `axis`, keeps the vertices short of it still
 *     (a rod inside the spine that belongs to the body mesh)
 *
 * @module core/screen-effects/effects/borg-model-layer
 */
import { Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Group, Box3, Vector3, Color, MathUtils, SRGBColorSpace } from 'three';
import { acquire, release, render, present, directSupported } from '../../packs/backgrounds/webgl/three-runtime.js';
import { loadModelFile, triangleCount } from '../../astrometrics/model/index.js';
import { resolveAssetFileUrl } from '../../../utils/asset-file-url.js';
import { lcardsLog } from '../../../utils/lcards-logging.js';

/** The worker's camera distance (CAM_D in the GL worker), cube units */
const CAM_D = 4.2;
/** The box's side, in cube units (the cube's corners stay inside it) */
const BOX_UNITS = 3.75;

/**
 * @typedef {{ material: string|string[], axis?: 'x'|'y'|'z', anchor: number, tip: number, from?: number, amplitude?: number, waves?: number, speed?: number }} BorgWiggle
 * @typedef {{ style?: 'tumble'|'portrait', rotation?: number[], frame?: string[], size?: number, offset?: number[], wiggle?: BorgWiggle[] }} BorgPresentation
 * @typedef {{ root: import('three').Object3D, presentation: BorgPresentation, triangles: number, loadMs: number }} PreparedModel
 */

/** @type {Map<string, Promise<PreparedModel>>} */
const prepared = new Map();

/**
 * A built-in model's presentation (`model_assets[key].presentation`).
 * @param {string} src
 * @returns {BorgPresentation}
 */
export function presentationFor(src) {
    if (!src.startsWith('builtin:')) return {};
    const am = /** @type {any} */ (window).lcards?.core?.assetManager;
    try {
        return am?.getRegistry?.('model')?.getMetadata?.(src.slice('builtin:'.length))?.presentation ?? {};
    } catch {
        return {};
    }
}

/**
 * Load and parse the model once (kept for later intros and the offline one);
 * a failed load is tried again next time.
 * @param {string} src - `builtin:<key>`, `media-source://...` or a path
 * @returns {Promise<PreparedModel>}
 */
export function prepareBorgModel(src) {
    let p = prepared.get(src);
    if (!p) {
        const t0 = performance.now();
        p = resolveAssetFileUrl(src, 'model')
            .then((url) => loadModelFile(url))
            .then((gltf) => ({ root: gltf.scene, presentation: presentationFor(src), triangles: triangleCount(gltf.scene), loadMs: Math.round(performance.now() - t0) }));
        p.catch(() => prepared.delete(src));
        prepared.set(src, p);
    }
    return p;
}

/**
 * Where the framed part sits and how big it is, in the file's (turned) space.
 * @param {import('three').Object3D} root - turned by `rotation`, world matrices current
 * @param {string[] | undefined} frame
 */
export function frameBox(root, frame) {
    const box = new Box3();
    if (!frame?.length) return box.setFromObject(root);
    root.traverse((o) => {
        const m = /** @type {any} */ (o);
        if (!m.isMesh) return;
        const names = [m.material].flat().map((x) => x?.name);
        if (names.some((n) => frame.includes(n))) box.expandByObject(m);
    });
    return box.isEmpty() ? box.setFromObject(root) : box;
}

/**
 * The fit of the framed box: scale (cube units per file unit) and the offset
 * that puts its centre at `offset`.
 * @param {Box3} box
 * @param {BorgPresentation} pres
 */
export function fitFrame(box, pres) {
    const size = box.getSize(new Vector3());
    const portrait = pres.style === 'portrait';
    const extent = portrait ? size.y : Math.max(size.x, size.y, size.z);
    const scale = (pres.size ?? (portrait ? 2.8 : 2)) / (extent || 1);
    const centre = box.getCenter(new Vector3());
    const [ox = 0, oy = 0] = pres.offset ?? [];
    return { scale, x: -centre.x * scale + ox, y: -centre.y * scale + oy, z: -centre.z * scale };
}

/**
 * GLSL for a wiggle: travelling waves across the part, growing from `anchor`
 * to `tip` along `axis`, in the mesh's own space.
 * @param {BorgWiggle} w
 */
function wiggleChunk(w) {
    const axis = w.axis ?? 'y';
    const across = axis === 'y' ? ['x', 'z'] : axis === 'x' ? ['y', 'z'] : ['x', 'y'];
    const f = (/** @type {number} */ n) => Number(n).toFixed(5);
    return `
        float lcS = clamp((transformed.${axis} - (${f(w.anchor)})) / (${f(w.tip - w.anchor)}), 0.0, 1.0);
        float lcW = lcS * lcS * ${f(w.amplitude ?? 0.05)}${w.from === undefined ? '' : ` * step(${f(w.from)}, transformed.${axis})`};
        float lcPh = 6.2831853 * ${f(w.waves ?? 1.5)} * lcS - uLcardsTime * ${f(w.speed ?? 0.0015)};
        transformed.${across[0]} += lcW * sin(lcPh);
        transformed.${across[1]} += lcW * 0.6 * cos(lcPh * 0.8 + 1.3);`;
}

/**
 * Give the meshes with a wiggling material their own copy of it, moved in the
 * vertex shader.
 * @param {import('three').Object3D} root
 * @param {BorgWiggle[]} wiggles
 * @returns {{ time: { value: number }, materials: import('three').Material[] }} the time uniform (ms) and the copies
 */
function applyWiggles(root, wiggles) {
    const time = { value: 0 };
    /** @type {import('three').Material[]} */
    const materials = [];
    if (!wiggles.length) return { time, materials };
    root.traverse((o) => {
        const m = /** @type {any} */ (o);
        if (!m.isMesh || Array.isArray(m.material)) return;
        const w = wiggles.find((x) => [x.material].flat().includes(m.material?.name));
        if (!w) return;
        const mat = m.material.clone();
        const chunk = wiggleChunk(w);
        mat.onBeforeCompile = (/** @type {any} */ shader) => {
            shader.uniforms.uLcardsTime = time;
            shader.vertexShader = 'uniform float uLcardsTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${chunk}`);
        };
        mat.customProgramCacheKey = () => `lcards-wiggle:${chunk}`;
        m.material = mat;
        materials.push(mat);
    });
    return { time, materials };
}

/**
 * The cube's emergence (the worker's `cubeAmt`), 0 to 1, smoothstepped.
 * @param {number} time - ms since the intro started
 * @param {number} cubeAt - ms the cube starts to emerge
 */
export function emergence(time, cubeAt) {
    const a = Math.min(1, Math.max(0, (time - cubeAt) / 3000));
    return a * a * (3 - 2 * a);
}

/**
 * @typedef {Object} BorgModelLayer
 * @property {(w: number, h: number) => void} resize
 * @property {(reduced: boolean) => void} motion
 * @property {() => void} stop
 * @property {{ frames: number, triangles: number, loadMs: number }} stats
 */

/**
 * Show a prepared model over the worker's canvas.
 * @param {Object} o
 * @param {HTMLElement} o.parent
 * @param {HTMLElement} o.after - the worker's canvas
 * @param {PreparedModel} o.model
 * @param {number} o.cubeAt - ms the cube starts to emerge (the layout's)
 * @param {number} o.W
 * @param {number} o.H
 * @param {number[]} o.glow - the intro's glow colour, 0-1 (the rim light)
 * @param {boolean} o.reducedMotion
 * @param {() => void} o.onLost - the shared WebGL context was lost: the worker draws its own cube again
 * @returns {BorgModelLayer}
 */
export function startBorgModelLayer({ parent, after, model, cubeAt, W, H, glow, reducedMotion, onLost }) {
    const pres = model.presentation ?? {};
    const stats = { frames: 0, triangles: model.triangles, loadMs: model.loadMs };
    const canvas = document.createElement('canvas');
    canvas.dataset.lcardsBorgModel = 'true';
    Object.assign(canvas.style, {
        position: 'absolute', pointerEvents: 'none', opacity: '0',
        // anything past the box (cables, a long hull) fades instead of a hard edge
        maskImage: 'radial-gradient(closest-side, #000 80%, transparent 100%)',
        webkitMaskImage: 'radial-gradient(closest-side, #000 80%, transparent 100%)',
    });
    parent.insertBefore(canvas, after.nextSibling);
    const direct = directSupported();
    const target = direct ? canvas.getContext('bitmaprenderer') : null;
    const ctx2d = direct ? null : canvas.getContext('2d');

    let stopped = false;
    let reduced = reducedMotion;
    let side = 0;
    let unitPx = 0;
    const user = { onContextLost: () => { if (!stopped) { stop(); onLost(); } } };
    acquire(user);

    const scene = new Scene();
    const camera = new PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 0, CAM_D);
    scene.add(new HemisphereLight(0xffffff, 0x202020, 1.4));
    const key = new DirectionalLight(0xffffff, 2.2);
    key.position.set(-2, 3, 4);
    scene.add(key);
    const rim = new DirectionalLight(new Color().setRGB(glow[0], glow[1], glow[2], SRGBColorSpace), 2.5);
    rim.position.set(2, -1, -4);
    scene.add(rim);

    // spin (motion) > fit (scale, centre) > turn (rotation) > the file's scene
    const spin = new Group();
    const fit = new Group();
    const turn = new Group();
    const root = model.root.clone(true);
    turn.add(root);
    fit.add(turn);
    spin.add(fit);
    scene.add(spin);
    const [rx = 0, ry = 0, rz = 0] = pres.rotation ?? [];
    turn.rotation.set(MathUtils.degToRad(rx), MathUtils.degToRad(ry), MathUtils.degToRad(rz));
    turn.updateMatrixWorld(true);
    const f = fitFrame(frameBox(turn, pres.frame), pres);
    fit.scale.setScalar(f.scale);
    fit.position.set(f.x, f.y, f.z);
    const wiggled = applyWiggles(root, pres.wiggle ?? []);
    const wiggleTime = wiggled.time;
    const portrait = pres.style === 'portrait';

    const layout = (/** @type {number} */ w, /** @type {number} */ h) => {
        unitPx = Math.min(w, h) * 0.2;
        side = Math.max(16, Math.round(unitPx * BOX_UNITS));
        canvas.width = side;
        canvas.height = side;
        Object.assign(canvas.style, { left: `${(w - side) / 2}px`, top: `${(h - side) / 2}px`, width: `${side}px`, height: `${side}px` });
        camera.fov = 2 * Math.atan((side / 2 / unitPx) / CAM_D) * 180 / Math.PI;
        camera.updateProjectionMatrix();
    };
    layout(W, H);

    /** @type {number | null} */
    let raf = null;
    const t0 = performance.now();
    const draw = (/** @type {number} */ now) => {
        // Reduced motion: the settled picture, still
        const time = reduced ? cubeAt + 3000 : now - t0;
        const amt = emergence(time, cubeAt);
        canvas.style.opacity = String(amt);
        if (amt <= 0) return;
        const t = reduced ? 0 : time;
        if (portrait) spin.rotation.set(0.04, 0.35 * Math.sin(t * 0.00025), 0.03 * Math.sin(t * 0.0004));
        else spin.rotation.set(0.42, t * 0.00021, 0.18, 'ZXY');
        spin.position.y = portrait ? 0.04 * Math.sin(t * 0.0006) : 0;
        spin.scale.setScalar(0.35 + 0.65 * amt);
        wiggleTime.value = t;
        const out = render(scene, camera, side, side);
        if (!out) return;
        if (target) present(target, out, side, side);
        else {
            ctx2d?.clearRect(0, 0, side, side);
            ctx2d?.drawImage(/** @type {CanvasImageSource} */ (out.source), 0, out.sy, side, side, 0, 0, side, side);
            out.done?.();
        }
        stats.frames++;
    };
    const frame = (/** @type {number} */ now) => {
        if (stopped) return;
        draw(now);
        // still: draw until the model is out, then stop
        if (reduced && emergence(cubeAt + 3000, cubeAt) >= 1 && stats.frames > 0) { raf = null; return; }
        raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    function stop() {
        stopped = true;
        if (raf !== null) cancelAnimationFrame(raf);
        raf = null;
        // the clone shares geometry and textures with the kept file; only the wiggle copies are its own
        for (const m of wiggled.materials) m.dispose();
        release(user);
        canvas.remove();
    }

    return {
        stats,
        resize(w, h) {
            if (stopped) return;
            layout(w, h);
            if (raf === null) raf = requestAnimationFrame(frame);
        },
        motion(r) {
            reduced = r;
            if (!stopped && raf === null) raf = requestAnimationFrame(frame);
        },
        stop() {
            if (!stopped) stop();
            lcardsLog.debug('[BorgModelLayer] stopped', { frames: stats.frames });
        },
    };
}
