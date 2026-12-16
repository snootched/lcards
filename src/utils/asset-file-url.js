/**
 * The URL of a file a config names: `builtin:<key>` from the LCARdS library
 * (models or images), `media-source://...` through the Home Assistant media
 * browser (LCARdS's My models folder, any image), anything else as given (a
 * built-in `/lcards/...` path resolves against the bundle folder). Shared by
 * the astrometrics card and the Borg intro's model.
 *
 * @module utils/asset-file-url
 */
import { bundleUrl } from './bundle-url.js';

/**
 * @param {string} src
 * @param {'model' | 'image'} kind
 * @returns {Promise<string>}
 */
export async function resolveAssetFileUrl(src, kind) {
    const am = /** @type {any} */ (window).lcards?.core?.assetManager;
    if (src.startsWith('builtin:')) {
        const key = src.slice('builtin:'.length);
        const url = kind === 'model' ? am?.resolveModelUrl?.(key) : am?.resolveImageUrl?.(key);
        if (!url) throw new Error(`no built-in ${kind} '${key}'`);
        return url;
    }
    if (src.startsWith('media-source://')) {
        const url = await am?.resolveMediaSourceUrl?.(src);
        if (!url) throw new Error(`could not resolve ${src} through the media browser`);
        return url;
    }
    return bundleUrl(src);
}
