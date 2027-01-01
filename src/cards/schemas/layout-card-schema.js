/**
 * Layout Card Schema
 *
 * JSON Schema for `custom:lcards-layout-card` — a CSS Grid container card.
 * Validation is intentionally lenient: the grid `layout` block accepts any CSS
 * grid property, and `cards[]` holds arbitrary HA card configs (only `type` is
 * required per card). Editing is handled by the Layout Studio, not schema-driven
 * forms, so there are no x-ui-hints here.
 *
 * `layoutViewSchema` (below) is the matching schema for the
 * `custom:lcards-layout-view` view type: same `layout` block and `cards[]`.
 *
 * @see src/cards/lcards-layout-card.js
 * @see src/views/lcards-layout-view.js
 */

import { whenSettingSchema } from './dynamic-values-schema.js';

const trackString = { type: 'string' };
// Written straight into CSS (layout-render.js): a CSS length string, or 0 (the one
// bare number CSS accepts; the shell strategy generates `padding: 0`).
const spacing = (what) => ({
    description: `${what}: a CSS length (e.g. 8px, 1rem 0) or 0`,
    oneOf: [{ type: 'string' }, { type: 'number', enum: [0] }],
});

// The layout entrance (src/views/layout-entrance.js): the grid cells come on in turn
// when the view opens. Names here must match ENTRANCE_PRESETS / ENTRANCE_ORDERS
// (tests/layout/layout-entrance.test.js checks).
export const entranceSchema = {
    type: 'object',
    additionalProperties: false,
    description: 'Entrance: when the view opens (or the layout card is shown) its grid cells come on one after another, any card in them included. Everything in one grid area enters together. A layout card in a cell that has an entrance of its own comes on with that one, at its cell\'s turn. Off under reduced motion and while editing.',
    properties: {
        preset: {
            type: 'string',
            enum: ['fade', 'slide', 'scale', 'flicker', 'power-fluctuation', 'glitch', 'crt'],
            default: 'fade',
            description: 'How each cell comes on: the card animation preset of that name, from hidden to shown and once (fade, slide, scale, flicker, power-fluctuation, glitch, crt).',
        },
        params: {
            type: 'object',
            additionalProperties: true,
            description: "The preset's own options (as in a card's animations), over the entrance defaults, e.g. duration or slide's from and distance.",
        },
        order: {
            type: 'string',
            enum: ['reading', 'columns', 'outward', 'random'],
            default: 'reading',
            description: 'The order the cells come on in: reading (rows, left to right), columns (columns, top to bottom), outward (nearest first, from the centre or from `from`), random. Cells with their own entrance.order go first.',
        },
        from: { type: 'string', description: 'With order: outward, the grid area the entrance spreads from (default: the centre of the grid).' },
        step: { type: 'number', minimum: 0, maximum: 2000, default: 60, description: 'Milliseconds between one cell coming on and the next.' },
        when: {
            type: 'string',
            enum: ['always', 'first'],
            default: 'always',
            description: 'always: each time the view opens; first: once per page load.',
        },
        enabled: { type: 'boolean', default: true, description: 'false turns the entrance off and keeps its settings.' },
    },
};

// A cell's place in the entrance: an area's (layout.areas.<name>.entrance) or a card's (view_layout.entrance)
export const cellEntranceSchema = {
    type: 'object',
    additionalProperties: false,
    description: "This cell's place in the layout entrance: order puts it first (lowest number first), skip leaves it out (it is simply there).",
    properties: {
        order: { type: 'number', description: 'Its place: cells with an order come on first, lowest number first, then the rest in the automatic order.' },
        skip: { type: 'boolean', description: 'true: no entrance for this cell; it is there from the start.' },
    },
};

const areaSettingsSchema = {
    type: 'object',
    additionalProperties: true,
    properties: {
        'background':          { type: 'string' },
        'background-image':    { type: 'string' },
        'background-size':     { type: 'string' },
        'background-position': { type: 'string' },
        'background-repeat':   { type: 'string' },
        'border-width':        { type: 'string' },
        'border-style':        { type: 'string' },
        'border-color':        { type: 'string' },
        'border-radius':       { type: 'string' },
        'place-self':          { type: 'string' },
        'margin':              { type: 'string' },
        'overflow':            { type: 'string' },
        'z-index':             { type: ['string', 'number'] },
        entrance:              cellEntranceSchema,
        visible: {
            anyOf: [{ type: 'boolean' }, whenSettingSchema],
            default: true,
            description: 'Whether the area is open: true, false, or { when: { ... } } on a console key (key, with the layout\'s console) or an entity. While it is off the area is closed: its cards and its surface are not drawn, and its row or column collapses when no card in another open area sits in that track alone, so the other tracks take the space; the tracks glide to their new sizes. A drawer is a side area that follows a key a button writes. Every area is open while editing.',
        },
        id: {
            type: 'string',
            pattern: '^[a-zA-Z0-9_-]+$',
            description: "A rule target id for this area: a rule's apply.animations item with overlay: <id> plays on the whole area, its surface and every card in it.",
        },
        tags: {
            type: 'array',
            items: { type: 'string', pattern: '^[a-zA-Z0-9_-]+$' },
            description: "Tags for rules: a rule's apply.animations item with tag: <name> plays on every area (and card) with the tag.",
        },
    },
};

const viewLayoutSchema = {
    type: 'object',
    additionalProperties: true,
    properties: {
        'grid-area':    { type: 'string' },
        'grid-column':  { type: ['string', 'number'], description: 'CSS grid-column: a line number (2), a span ("span 2") or a range ("1 / 3").' },
        'grid-row':     { type: ['string', 'number'], description: 'CSS grid-row: a line number (3), a span ("span 2") or a range ("2 / 4").' },
        'place-self':   { type: 'string' },
        'align-self':   { type: 'string' },
        'justify-self': { type: 'string' },
        'margin':       { type: 'string' },
        'overflow':     { type: 'string' },
        'z-index':      { type: ['string', 'number'] },
        entrance:       cellEntranceSchema,
        scroll_into_view: { ...whenSettingSchema, description: 'In a layout card with layout.scroll: { when: { ... } } on a console key (key, with the layout\'s console) or an entity. When the condition starts to hold the grid scrolls until this card is in view: the tile of the selected item, wherever it was selected.' },
    },
};

const layoutSchema = {
    type: 'object',
    additionalProperties: true,
    properties: {
        'grid-template-columns': trackString,
        'grid-template-rows':    trackString,
        'grid-template-areas':   trackString,
        'grid-gap':              trackString,
        'gap':                   trackString,
        'height':                trackString,
        'margin':                spacing('Margin around the grid'),
        'padding':               spacing('Padding inside the grid'),
        'card_margin':           spacing('Margin around each card in the grid'),
        'card_overflow':         trackString,
        'place-items':           trackString,
        'place-content':         trackString,
        'grid-auto-flow':        trackString,
        'grid-auto-rows':        trackString,
        'grid-auto-columns':     trackString,
        'mediaquery':            { type: 'object', additionalProperties: true },
        entrance:                entranceSchema,
        glide_changes: { type: 'boolean', default: true, description: 'An area that opens or closes (its visible) glides: its row or column grows or shrinks. false: it changes at once, for areas that swap two states of one thing.' },
        scroll: { type: 'boolean', default: false, description: 'Layout card only. true: cells that do not fit the card are reached by a swipe or the wheel inside it, and a mark at each edge says how many are past it (cells under 32 px, such as dividers and headings, are not counted); a tap on a mark moves the grid that way. A card with view_layout.scroll_into_view comes into view by itself. Give the grid cells a least size, such as minmax(72px, 1fr), or they shrink to fit. Off while editing.' },
        'areas': {
            type: 'object',
            additionalProperties: areaSettingsSchema,
        },
    },
};

const childCardsSchema = {
    type: 'array',
    description: 'Cards placed in the grid. Each is any Home Assistant card config; `view_layout` places it in a grid area.',
    items: {
        type: 'object',
        required: ['type'],
        additionalProperties: true,
        properties: {
            type: { type: 'string' },
            view_layout: viewLayoutSchema,
        },
    },
};

/**
 * `starter`: written by a starter of the Layout Studio into the layout it builds. Nothing on a dashboard reads it.
 */
const starterSchema = {
    type: 'object',
    description: 'Written by a starter of the Layout Studio: the starter this layout was made with, the answers it was given and a mark of what it built, so the Studio shows the answers again and can build the layout again from them. The dashboard does not read it. Taken out, the Studio begins with the starter\'s own defaults.',
    properties: {
        id: { type: 'string', pattern: '^[a-z0-9_-]{1,64}$', description: 'The id of the starter', examples: ['weather_console'] },
        version: { type: 'integer', minimum: 1, description: 'The version of the starter\'s questions the answers are for' },
        answers: { type: 'object', additionalProperties: true, description: 'The answers the layout was built with, by question' },
        built: { type: 'string', pattern: '^[a-z0-9]{1,16}$', description: 'A short mark of the grid and the cards as the starter built them. The Studio compares it with the layout to say whether anything was changed by hand since, before it builds the layout again. Written by the Studio; without it the Studio cannot tell.', examples: ['1k2j9xq'] }
    },
    required: ['id'],
    additionalProperties: false,
    'x-ui-hints': { hidden: true },
    examples: [{ id: 'weather_console', version: 1, answers: { console_id: 'weather', forecast_days: 8 }, built: '1k2j9xq' }]
};

export const layoutCardSchema = {
    type: 'object',
    required: ['type'],
    additionalProperties: true,
    properties: {
        type: {
            type: 'string',
            const: 'custom:lcards-layout-card',
            'x-ui-hints': { hidden: true },
        },
        layout: layoutSchema,
        console: { type: 'string', pattern: '^[a-z0-9_-]{1,32}$', description: 'The console whose keys the layout\'s own settings read (an area\'s visible). The cards in the layout name their console themselves.' },
        reset_after: { type: 'number', minimum: 1, description: 'Seconds without a touch on the layout before every console key its areas follow (visible) returns to its default: drawers opened by hand close again. Left out: they stay as they were left.', examples: [300] },
        reset_keys: { type: 'array', items: { type: 'string', pattern: '^[a-z0-9_.-]{1,64}$' }, uniqueItems: true, description: 'With reset_after: the keys of the layout\'s console that return to their defaults, and no others. For a layout whose areas also follow keys that should stay as they were left (a selected place, a switch). Left out: every key its areas follow.', examples: [['drawer.layers', 'drawer.place']] },
        starter: starterSchema,
        // The card itself may carry view_layout when placed inside a layout view.
        view_layout: viewLayoutSchema,
        cards: childCardsSchema,
    },
};

/**
 * `custom:lcards-layout-view`: one entry under a dashboard's `views:`. Standard
 * HA view keys (title, path, icon, theme, background, visible, subview, ...)
 * pass through, so the schema stays open.
 */
export const layoutViewSchema = {
    type: 'object',
    title: 'LCARdS Layout View',
    description: 'Dashboard view type whose whole view is a CSS grid. Uses the lovelace-layout-card grid-layout schema: a `layout` block plus `cards` placed by `view_layout.grid-area`.',
    required: ['type'],
    additionalProperties: true,
    properties: {
        type: {
            type: 'string',
            const: 'custom:lcards-layout-view',
        },
        layout: layoutSchema,
        console: { type: 'string', pattern: '^[a-z0-9_-]{1,32}$', description: 'The console whose keys the layout\'s own settings read (an area\'s visible). The cards in the layout name their console themselves.' },
        reset_after: { type: 'number', minimum: 1, description: 'Seconds without a touch on the layout before every console key its areas follow (visible) returns to its default: drawers opened by hand close again. Left out: they stay as they were left.', examples: [300] },
        reset_keys: { type: 'array', items: { type: 'string', pattern: '^[a-z0-9_.-]{1,64}$' }, uniqueItems: true, description: 'With reset_after: the keys of the layout\'s console that return to their defaults, and no others. For a layout whose areas also follow keys that should stay as they were left (a selected place, a switch). Left out: every key its areas follow.', examples: [['drawer.layers', 'drawer.place']] },
        starter: starterSchema,
        cards: childCardsSchema,
    },
};
