/**
 * Warp Core Component
 *
 * Our own drawing of the U.S.S. Enterprise NCC-1701-D warp core as a schematic
 * (after the design seen in Star Trek: The Next Generation; Star Trek is owned by
 * CBS Studios Inc.), made in code by scripts/make-warp-core.mjs. Every part is a
 * segment. The drawing carries its groups and part colours in data-lcards-* markup
 * (src/cards/svg-groups.js), so `warp_core.groups.<name>.entity` is all a group needs:
 *   - matter, antimatter (level): the constriction segments, lit from the chamber out
 *   - hatch (state): the reaction chamber's dilithium hatch
 *
 * @module core/packs/components/warp_core
 */

import { warpCoreSvg } from './warp-core-svg.js';

/** @type {Object.<string, Object>} */
export const warpCoreComponents = {
    'warp_core': {
        svg: warpCoreSvg,
        orientation: 'vertical',
        features: ['multi-segment', 'state-based-styling', 'groups'],
        // The part colours come from the drawing (data-lcards-fill)
        segments: {},
        presets: { default: {} },
        metadata: {
            type: 'warp_core',
            card_type: 'button',
            pack: 'lcards_buttons',
            id: 'warp_core',
            name: 'Warp Core',
            description: 'The Enterprise-D warp core as a schematic: groups matter and antimatter (lit from the chamber out) and hatch',
            groups: ['matter', 'antimatter', 'hatch'],
            credit: 'Warp core, U.S.S. Enterprise NCC-1701-D, after the design seen in Star Trek: The Next Generation. Star Trek is owned by CBS Studios Inc. Drawn by LCARdS (scripts/make-warp-core.mjs) as part of a non-commercial fan production.',
            version: '1.0.0'
        }
    }
};
