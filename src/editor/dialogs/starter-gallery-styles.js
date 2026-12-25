/**
 * @fileoverview The look of a Studio's Starters tab: groups of tiles (picture,
 * title, one line), and an open starter (picture, description, settings, YAML,
 * actions). Shared by the Astrometrics Studio and the Layout Studio.
 */
import { css } from 'lit';

export const starterGalleryStyles = css`
  .starter-group { margin-bottom: var(--ha-space-3); }
  .starter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: var(--ha-space-3); }
  .starter-tile { display: flex; flex-direction: column; gap: var(--ha-space-1); padding: 0 0 var(--ha-space-2); text-align: start; cursor: pointer;
    font: inherit; color: inherit; background: none; overflow: hidden;
    border: var(--ha-border-width-sm) solid var(--divider-color); border-radius: var(--ha-border-radius-lg); }
  .starter-tile:hover, .starter-tile:focus-visible { border-color: var(--primary-color); outline: none; }
  .starter-tile .starter-title, .starter-tile .starter-summary { padding: 0 var(--ha-space-2); }
  .starter-title { font-weight: var(--ha-font-weight-medium); }
  .starter-summary { font-size: var(--ha-font-size-s, 12px); color: var(--secondary-text-color); }
  .starter-picture { position: relative; aspect-ratio: 16 / 9; display: flex; align-items: center; justify-content: center; background: black; }
  .starter-picture ha-icon { --mdc-icon-size: 32px; color: var(--secondary-text-color); }
  .starter-picture img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .starter-detail > .starter-picture { border-radius: var(--ha-border-radius-lg); overflow: hidden; margin-bottom: var(--ha-space-3); }
  .starter-detail-title { display: flex; align-items: center; gap: var(--ha-space-2); margin: 0 0 var(--ha-space-2); }
  .starter-description { margin: 0 0 var(--ha-space-2); }
  .starter-adds { margin: 0 0 var(--ha-space-3); }
  .starter-detail lcards-form-section { margin-bottom: var(--ha-space-3); }
  .starter-yaml { max-height: 320px; overflow: auto; margin: 0; padding: var(--ha-space-2) var(--ha-space-3);
    font-family: var(--ha-font-family-code, monospace); font-size: var(--ha-font-size-s, 12px); white-space: pre;
    border-radius: var(--ha-border-radius-md); background-color: color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent)); }
  .starter-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--ha-space-2); }
`;
