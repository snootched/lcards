/**
 * @fileoverview The Borg intro's scenes: which screen effect plays on the
 * canvas while the dashboard is assimilated. One list for the manager, the
 * connection overlay's warm-up and the connectivity tab.
 *
 * A scene is named by its short key (`scene: assault`, the action's field and
 * the console API) or by its screen-effect preset (`preset: borg-assault`,
 * what the connection overlay stores in `message.borgLayers.canvas`).
 *
 * @module core/borg/borg-scenes
 */

/** Scene key -> the canvas preset that plays it. The first is the default. */
export const BORG_SCENES = Object.freeze({
    tendrils: 'borg-assimilation',
    assault: 'borg-assault',
    queen: 'borg-queen',
});

/** The scenes' presets, the default first */
export const BORG_SCENE_PRESETS = Object.freeze(Object.values(BORG_SCENES));

/**
 * The canvas preset for a scene key or preset name; the tendrils for anything else.
 * @param {unknown} value
 * @returns {string}
 */
export function borgScenePreset(value) {
    if (typeof value !== 'string') return BORG_SCENES.tendrils;
    const key = value.trim().toLowerCase();
    /** @type {Record<string, string>} */
    const scenes = BORG_SCENES;
    if (Object.prototype.hasOwnProperty.call(scenes, key)) return scenes[key];
    return /** @type {readonly string[]} */ (BORG_SCENE_PRESETS).includes(key) ? key : BORG_SCENES.tendrils;
}

/** The ships the assault can be fought by (the scene is posed for these two); the first is the default */
export const BORG_ASSAULT_MODELS = Object.freeze(['builtin:borg_cube', 'builtin:borg_sphere']);

/**
 * The assault's model from its `src` setting: the cube for anything but the sphere.
 * @param {unknown} src
 * @returns {string}
 */
export function borgAssaultModel(src) {
    const s = typeof src === 'string' ? src.trim() : '';
    return /** @type {readonly string[]} */ (BORG_ASSAULT_MODELS).includes(s) ? s : BORG_ASSAULT_MODELS[0];
}

/**
 * The 3D models a scene's canvas settings show, for the warm-up (the offline
 * intro cannot fetch them).
 * @param {Record<string, any>} canvas - `intro.canvas` / `borgLayers.canvas`
 * @returns {string[]}
 */
export function borgSceneModels(canvas = {}) {
    const preset = borgScenePreset(canvas.scene ?? canvas.preset);
    const src = typeof canvas.src === 'string' && canvas.src.trim() ? canvas.src.trim() : 'builtin:borg_cube';
    if (preset === BORG_SCENES.assault) return [borgAssaultModel(canvas.src)];
    if (preset === BORG_SCENES.queen) return canvas.locutus === false ? ['builtin:borg_queen'] : ['builtin:borg_queen', 'builtin:borg_locutus'];
    return canvas.cube !== false && canvas.cubeStyle === 'model' ? [src] : [];
}
