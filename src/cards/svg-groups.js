/**
 * SVG groups: a group is one segment config shared by several parts of a drawing
 * (svg.groups, <component>.groups): its entity, attribute, state colours and actions
 * apply to every member, and a part's own segment config wins over it. The groups and
 * the parts' default colours can come from the drawing's own markup, so a drawing made
 * for LCARdS works with one line of YAML per group (reports/schematic-plan.md).
 *
 * Markup (any element of the SVG):
 *   data-lcards-group="a b"   the element joins groups a and b. An element with an id is a
 *                             member itself; one without (a <g>) makes its child elements
 *                             members.
 *   data-lcards-type          what the group does: level | state (default state)
 *   data-lcards-order="n"     the member's place in the group (else document order)
 *   data-lcards-dim           a level group's colour for unlit parts
 *   data-lcards-entity        a default entity for the group
 *   data-lcards-fill          a part's default fill colour (a segment default, any part)
 *
 * Types:
 *   state  every member follows the entity's state with the group's state colours; a tap
 *          opens more-info unless the group has a tap_action
 *   level  the members light one by one as the value rises through `input`: a part the
 *          value has reached counts as `active` (number keys such as above:80 still
 *          apply to it), one it has not reached as `inactive`
 *
 * YAML, under svg.groups.<name>: { type, segments, entity, attribute, input, style,
 * tap_action, hold_action, double_tap_action } adds a group or changes one from the
 * markup (segments replaces its members). A group is also an animation target by name
 * (`target: <name>`): the animation runs over its parts.
 *
 * @module cards/svg-groups
 */

/** @typedef {'level'|'state'} GroupType */
/**
 * @typedef {{ type: GroupType, ids: string[], selector: string|null, dim?: string, entity?: string,
 *   attribute?: string, input?: number[], style?: Record<string, any>, tap_action?: any, hold_action?: any,
 *   double_tap_action?: any }} SvgGroup
 */

export const GROUP_TYPES = /** @type {const} */ (['level', 'state']);

/** The keys a group shares with a segment config, handed to each member as they are. */
export const GROUP_SEGMENT_KEYS = /** @type {const} */ (['style', 'tap_action', 'hold_action', 'double_tap_action']);

/** No float noise in a threshold (12.5, not 12.500000001). */
const round = (/** @type {number} */ n) => Math.round(n * 10000) / 10000;
const cssId = (/** @type {string} */ id) => `#${typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : id}`;

/**
 * Groups and default fills from a drawing's markup.
 * @param {Element|null|undefined} root - the parsed <svg> element
 * @returns {{ groups: Record<string, SvgGroup>, fills: Record<string, string> }}
 */
export function groupsFromMarkup(root) {
    /** @type {Record<string, string>} */
    const fills = {};
    /** @type {Record<string, { type?: string, dim?: string, entity?: string, members: { id: string|null, order: number, index: number }[], containers: string[] }>} */
    const raw = {};
    if (!root?.querySelectorAll) return { groups: {}, fills };
    const all = [...root.querySelectorAll('*')];
    const indexOf = new Map(all.map((el, i) => [el, i]));
    for (const el of all) {
        const fill = el.getAttribute('data-lcards-fill');
        if (fill && el.id) fills[el.id] = fill;
    }
    for (const el of root.querySelectorAll('[data-lcards-group]')) {
        const names = (el.getAttribute('data-lcards-group') ?? '').split(/\s+/).filter(Boolean);
        const members = el.id ? [el] : [...el.children];
        for (const name of names) {
            const g = (raw[name] ??= { members: [], containers: [] });
            g.type ??= el.getAttribute('data-lcards-type') ?? undefined;
            g.dim ??= el.getAttribute('data-lcards-dim') ?? undefined;
            g.entity ??= el.getAttribute('data-lcards-entity') ?? undefined;
            if (!el.id) g.containers.push(name);
            for (const m of members) {
                const order = Number(m.getAttribute('data-lcards-order'));
                g.members.push({ id: m.id || null, order: Number.isFinite(order) && order > 0 ? order : Infinity, index: indexOf.get(m) ?? 0 });
            }
        }
    }
    /** @type {Record<string, SvgGroup>} */
    const groups = {};
    for (const [name, g] of Object.entries(raw)) {
        const sorted = [...g.members].sort((a, b) => (a.order - b.order) || (a.index - b.index));
        const ids = /** @type {string[]} */ (sorted.map((m) => m.id).filter((id) => !!id));
        const parts = [...new Set(ids)].map(cssId);
        if (g.containers.length) parts.push(`[data-lcards-group~="${name}"] > *`);
        groups[name] = {
            type: /** @type {GroupType} */ (GROUP_TYPES.includes(/** @type {any} */ (g.type)) ? g.type : 'state'),
            ids: [...new Set(ids)],
            selector: parts.length ? parts.join(', ') : null,
            ...(g.dim ? { dim: g.dim } : {}),
            ...(g.entity ? { entity: g.entity } : {}),
        };
    }
    return { groups, fills };
}

/**
 * The drawing's groups with the user's svg.groups over them.
 * @param {Record<string, SvgGroup>} markup
 * @param {Record<string, any>|undefined} yaml
 * @returns {Record<string, SvgGroup>}
 */
export function resolveGroups(markup, yaml) {
    /** @type {Record<string, SvgGroup>} */
    const out = { ...markup };
    for (const [name, cfg] of Object.entries(yaml ?? {})) {
        if (!cfg || typeof cfg !== 'object') continue;
        const base = out[name] ?? { type: 'state', ids: [], selector: null };
        const ids = Array.isArray(cfg.segments) ? cfg.segments.map(String) : base.ids;
        out[name] = {
            ...base,
            ...(cfg.type ? { type: cfg.type } : {}),
            ids,
            selector: Array.isArray(cfg.segments) ? (ids.length ? ids.map(cssId).join(', ') : null) : base.selector,
            ...(cfg.entity ? { entity: cfg.entity } : {}),
            ...(cfg.attribute ? { attribute: cfg.attribute } : {}),
            ...(cfg.input ? { input: cfg.input } : {}),
            ...Object.fromEntries(GROUP_SEGMENT_KEYS.filter((k) => cfg[k] !== undefined && cfg[k] !== null).map((k) => [k, cfg[k]])),
        };
    }
    return out;
}

/**
 * Segment layers for a drawing's groups.
 * @param {Record<string, SvgGroup>} groups - resolveGroups()
 * @param {Record<string, string>} fills - groupsFromMarkup().fills
 * @returns {{ defaults: Record<string, any>, bindings: Record<string, any> }}
 *   defaults: each part's markup fill (the lowest layer); bindings: what each group gives
 *   its members (above the defaults, below the user's own segments). A level member
 *   carries `level: { at, rising }`: the button counts it as active once the value passes
 *   `at` (LCARdSButton._segmentLevelState).
 */
export function groupLayers(groups, fills) {
    /** @type {Record<string, any>} */
    const defaults = {};
    for (const [id, fill] of Object.entries(fills)) defaults[id] = { style: { fill } };
    /** @type {Record<string, any>} */
    const bindings = {};
    for (const g of Object.values(groups)) {
        const source = g.entity ? { entity: g.entity, ...(g.attribute ? { attribute: g.attribute } : {}) } : {};
        const shared = Object.fromEntries(GROUP_SEGMENT_KEYS.filter((k) => g[k] !== undefined).map((k) => [k, g[k]]));
        if (!g.entity && !Object.keys(shared).length) continue;
        if (g.type !== 'level' || !g.entity) {
            // state: the members share the config; a bound group opens more-info on a tap
            for (const id of g.ids) bindings[id] = { ...(bindings[id] ?? {}), ...source, ...(g.entity ? { tap_action: { action: 'more-info' } } : {}), ...shared };
            continue;
        }
        // level: part i+1 is reached once the value passes its share of the range (none at `low`)
        const [low, high] = g.input ?? [0, 100];
        const step = (high - low) / Math.max(g.ids.length, 1);
        const own = typeof g.style?.fill === 'string' ? { active: g.style.fill } : (g.style?.fill ?? {});
        g.ids.forEach((id, i) => {
            const fill = {
                ...('active' in own || 'default' in own ? {} : { active: fills[id] ?? 'var(--lcards-orange)' }),
                inactive: g.dim ?? 'var(--lcards-gray-darkest)',
                ...own,
            };
            bindings[id] = { ...(bindings[id] ?? {}), ...source, ...shared, style: { ...(g.style ?? {}), fill }, level: { at: round(low + i * step), rising: step >= 0 } };
        });
    }
    return { defaults, bindings };
}

/**
 * A drawing's groups from its markup with the user's over them, for the editor (needs a
 * DOMParser). `fromDrawing` names the groups the markup declares.
 * @param {string} content - the SVG markup
 * @param {Record<string, any>} [yaml] - svg.groups or <component>.groups
 * @returns {{ groups: Record<string, SvgGroup>, fromDrawing: Set<string> }}
 */
export function drawingGroups(content, yaml) {
    /** @type {Record<string, SvgGroup>} */
    let markup = {};
    if (content && /data-lcards-group/.test(content) && typeof DOMParser !== 'undefined') {
        try {
            markup = groupsFromMarkup(new DOMParser().parseFromString(content, 'image/svg+xml').documentElement).groups;
        } catch (_) { /* an unreadable drawing has no groups */ }
    }
    return { groups: resolveGroups(markup, yaml), fromDrawing: new Set(Object.keys(markup)) };
}
