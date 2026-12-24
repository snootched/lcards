/**
 * @fileoverview The Connectivity tab's picture tiles: the overlay's display style and
 * the Borg scene, each a picture of what it looks like (scripts/connectivity-pictures.mjs
 * renders them into src/assets/images/connectivity/, served at
 * /lcards/images/connectivity/). In the look of the Chart Studio's type tiles and the
 * Astrometrics starters: outlined, the picture edge to edge on top, a title and a line.
 *
 * A radio group (role="radiogroup", each tile role="radio"): a click, Enter or Space
 * picks a tile, the arrow keys move between them.
 *
 * @module panels/components/connectivity-tiles
 */
import { html, css } from 'lit';
import { bundleUrl } from '../../utils/bundle-url.js';

/**
 * @typedef {Object} PictureTile
 * @property {string} value - what picking it writes
 * @property {string} label
 * @property {string} desc - one line under the title
 * @property {string} picture - the picture's name (CONNECTIVITY_PICTURES)
 * @property {string} icon - shown when the picture cannot load
 */

/** @type {readonly PictureTile[]} the overlay's display styles (`message.mode`) */
export const MODE_TILES = Object.freeze([
    { value: 'text', label: 'Simple text', desc: 'A message over the dashboard, in your font and colours', picture: 'mode-text', icon: 'mdi:format-text' },
    { value: 'card', label: 'Custom card', desc: 'Any Home Assistant card, from its YAML', picture: 'mode-card', icon: 'mdi:card-outline' },
    { value: 'borg', label: 'Resistance is Futile', desc: 'The Borg assimilate the dashboard, and leave on reconnect', picture: 'mode-borg', icon: 'mdi:cube-outline' },
]);

/** @type {readonly PictureTile[]} the Borg scenes (`message.borgLayers.canvas.preset`) */
export const SCENE_TILES = Object.freeze([
    { value: 'borg-assimilation', label: 'Tendrils', desc: 'Tendrils overrun the screen and a cube emerges', picture: 'scene-tendrils', icon: 'mdi:vector-polyline' },
    { value: 'borg-assault', label: 'Assault', desc: 'A cube cuts the dashboard apart or blasts it', picture: 'scene-assault', icon: 'mdi:cube-scan' },
    { value: 'borg-queen', label: 'Queen', desc: 'The Queen docks into the dashboard, drones in alcoves', picture: 'scene-queen', icon: 'mdi:account-supervisor-circle' },
]);

/** Every picture the tiles show: the picture script renders each, a test checks each exists */
export const CONNECTIVITY_PICTURES = Object.freeze([...new Set([...MODE_TILES, ...SCENE_TILES].map((t) => t.picture))]);

/**
 * A tile's picture URL.
 * @param {string} name
 */
export function connectivityPicture(name) {
    return bundleUrl(`/lcards/images/connectivity/${name}.webp`);
}

/**
 * Arrow keys move between the tiles of a group, Enter and Space pick.
 * @param {KeyboardEvent} e
 * @param {readonly PictureTile[]} tiles
 * @param {number} index
 * @param {(value: string) => void} onPick
 */
function onTileKey(e, tiles, index, onPick) {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        // the picked tile again changes nothing (and leaves the tab without edits)
        if (/** @type {HTMLElement} */ (e.currentTarget).getAttribute('aria-checked') !== 'true') onPick(tiles[index].value);
        return;
    }
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (index + step + tiles.length) % tiles.length;
    const group = /** @type {HTMLElement} */ (e.currentTarget).parentElement;
    /** @type {HTMLElement | undefined} */ (group?.children[next])?.focus();
    onPick(tiles[next].value);
}

/**
 * A row of picture tiles, one picked.
 * @param {Object} o
 * @param {readonly PictureTile[]} o.tiles
 * @param {string} o.value - the picked tile's value
 * @param {string} o.label - the group's name, for screen readers
 * @param {(value: string) => void} o.onPick
 */
export function renderPictureTiles({ tiles, value, label, onPick }) {
    return html`
        <div class="picture-tiles" role="radiogroup" aria-label=${label}>
            ${tiles.map((t, i) => {
                const picked = t.value === value;
                return html`
                    <div
                        class="picture-tile ${picked ? 'selected' : ''}"
                        role="radio"
                        aria-checked=${picked ? 'true' : 'false'}
                        tabindex=${picked || (!tiles.some((x) => x.value === value) && i === 0) ? '0' : '-1'}
                        data-value=${t.value}
                        title=${t.desc}
                        @click=${() => { if (t.value !== value) onPick(t.value); }}
                        @keydown=${(/** @type {KeyboardEvent} */ e) => onTileKey(e, tiles, i, onPick)}>
                        <img class="picture-tile-picture" src=${connectivityPicture(t.picture)} alt="" loading="lazy"
                            @error=${(/** @type {Event} */ e) => { /** @type {HTMLElement} */ (e.target).replaceWith(Object.assign(document.createElement('ha-icon'), { icon: t.icon })); }}>
                        <span class="picture-tile-title">${t.label}</span>
                        <span class="picture-tile-summary">${t.desc}</span>
                    </div>
                `;
            })}
        </div>
    `;
}

/** The tiles' look (the Chart Studio's type tiles) */
export const pictureTileStyles = css`
    .picture-tiles {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
        gap: var(--ha-space-3);
        max-width: 720px;
    }
    .picture-tile {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-1);
        padding: 0 0 var(--ha-space-2);
        text-align: start;
        cursor: pointer;
        overflow: hidden;
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-lg);
    }
    .picture-tile:hover,
    .picture-tile:focus-visible {
        border-color: var(--primary-color);
        outline: none;
    }
    .picture-tile.selected {
        border: var(--ha-border-width-md) solid var(--primary-color);
    }
    .picture-tile-title,
    .picture-tile-summary {
        padding: 0 var(--ha-space-2);
    }
    .picture-tile-title {
        font-size: var(--ha-font-size-m);
        font-weight: var(--ha-font-weight-medium);
    }
    .picture-tile.selected .picture-tile-title {
        color: var(--primary-color);
    }
    .picture-tile-summary {
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
    }
    .picture-tile-picture {
        display: block;
        width: 100%;
        aspect-ratio: 16 / 9;
        object-fit: cover;
        background: black;
    }
    .picture-tile > ha-icon {
        --mdc-icon-size: 32px;
        align-self: center;
        display: flex;
        align-items: center;
        aspect-ratio: 16 / 9;
        color: var(--secondary-text-color);
    }
`;
