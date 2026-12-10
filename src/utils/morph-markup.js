/**
 * @fileoverview morphMarkup(): render a generated SVG/HTML string and, on later
 * renders, apply only what changed in the string to the nodes already on the page.
 *
 * unsafeHTML() treats its string as opaque: one changed character discards the
 * whole subtree. Every node is then parsed and created again, action handlers,
 * hover listeners and animation scopes are attached again, anime.js targets
 * detach and a canvas texture's host is replaced (2026-12-09 perf review).
 *
 * morphMarkup() keeps the nodes. It parses the new string into an inert template
 * and compares it with the previous string's tree, not with the live nodes, so:
 *
 *   - an attribute or a text is written only when the generated value changed;
 *   - whatever else changed the live nodes since (anime.js, hover and pressed
 *     colours, a canvas appended to a texture host, attributes set by action
 *     setup) stays as it is, exactly as long as the generated value stays the
 *     same (the rule a Lit binding follows);
 *   - a subtree identical in both strings is never looked at on the page.
 *
 * Where the structure differs (another element, another number of children, an
 * element with another id), that subtree is replaced, as unsafeHTML() would have
 * replaced everything, and `onReplace` tells the card that nodes were swapped so
 * it attaches its handlers again.
 *
 * Replacing the nodes also threw away what other code had written on them. For the
 * attributes named in `resetAttributes` (the button's `fill` and `stroke`, which the
 * hover handler writes), each changed render still does: they go back to their
 * generated values, and the card's setup after the render writes them again.
 *
 * Off switch for comparing the two paths on a device: the page URL parameter
 * `?lcards_morph=0`, or `localStorage['lcards-render-morph'] = 'off'` and a reload.
 *
 * @module utils/morph-markup
 */

import { noChange } from 'lit';
import { Directive, directive, PartType } from 'lit/directive.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';

/** Attributes that identify a node: another value means another node, not a change. */
const IDENTITY_ATTRIBUTES = ['id', 'data-field-id', 'data-segment-id', 'data-overlay-id'];

/**
 * Whether morphing is on for this page (read once).
 * @returns {boolean}
 */
function readMorphEnabled() {
    try {
        const param = new URLSearchParams(globalThis.location?.search ?? '').get('lcards_morph');
        if (param === '0' || param === 'off') return false;
        if (globalThis.localStorage?.getItem('lcards-render-morph') === 'off') return false;
    } catch {
        // storage blocked: the default applies
    }
    return true;
}

const MORPH_ENABLED = readMorphEnabled();

/** @returns {boolean} whether morphMarkup() patches nodes (false: it renders like unsafeHTML()) */
export function isMorphEnabled() {
    return MORPH_ENABLED;
}

/**
 * Write the attributes that differ between two generated elements to the live one.
 * @param {Element} live
 * @param {Element} prev
 * @param {Element} next
 */
function patchAttributes(live, prev, next) {
    for (const attr of Array.from(next.attributes)) {
        const before = attr.namespaceURI
            ? prev.getAttributeNS(attr.namespaceURI, attr.localName)
            : prev.getAttribute(attr.name);
        if (before === attr.value) continue;
        if (attr.namespaceURI) live.setAttributeNS(attr.namespaceURI, attr.name, attr.value);
        else live.setAttribute(attr.name, attr.value);
    }
    for (const attr of Array.from(prev.attributes)) {
        const still = attr.namespaceURI
            ? next.hasAttributeNS(attr.namespaceURI, attr.localName)
            : next.hasAttribute(attr.name);
        if (still) continue;
        if (attr.namespaceURI) live.removeAttributeNS(attr.namespaceURI, attr.localName);
        else live.removeAttribute(attr.name);
    }
}

/**
 * Whether a live node can take the change from `prev` to `next` in place.
 * @param {Node} live
 * @param {Node} prev
 * @param {Node} next
 * @returns {boolean}
 */
function sameNode(live, prev, next) {
    if (prev.nodeType !== next.nodeType || live.nodeType !== prev.nodeType) return false;
    if (prev.nodeName !== next.nodeName || live.nodeName !== prev.nodeName) return false;
    if (prev.nodeType !== Node.ELEMENT_NODE) return true;
    const p = /** @type {Element} */ (prev);
    const n = /** @type {Element} */ (next);
    return IDENTITY_ATTRIBUTES.every(name => p.getAttribute(name) === n.getAttribute(name));
}

/**
 * Apply the change from one generated node to the next on its live counterpart.
 * @param {Node} live
 * @param {Node} prev
 * @param {Node} next
 * @param {{ replaced: boolean }} result
 */
function patchNode(live, prev, next, result) {
    if (prev.isEqualNode(next)) return;

    if (!sameNode(live, prev, next)) {
        /** @type {ChildNode} */ (live).replaceWith(document.importNode(next, true));
        result.replaced = true;
        return;
    }

    if (next.nodeType !== Node.ELEMENT_NODE) {
        // text, comment, CDATA
        if (prev.nodeValue !== next.nodeValue) live.nodeValue = next.nodeValue;
        return;
    }

    const liveEl = /** @type {Element} */ (live);
    const prevEl = /** @type {Element} */ (prev);
    const nextEl = /** @type {Element} */ (next);
    patchAttributes(liveEl, prevEl, nextEl);

    const prevKids = prevEl.childNodes;
    const nextKids = nextEl.childNodes;
    let kidsEqual = prevKids.length === nextKids.length;
    for (let i = 0; kidsEqual && i < prevKids.length; i++) {
        kidsEqual = prevKids[i].isEqualNode(nextKids[i]);
    }
    // Same generated children: whatever the page holds under this node stays
    // (a texture canvas in its host, content a card injected into a zone)
    if (kidsEqual) return;

    const liveKids = liveEl.childNodes;
    if (prevKids.length !== nextKids.length || liveKids.length !== prevKids.length) {
        // Another shape, or the page's children no longer line up with the string's
        liveEl.replaceChildren(...Array.from(nextKids, kid => document.importNode(kid, true)));
        result.replaced = true;
        return;
    }
    // A live child replaced in the loop keeps its position, so the index holds
    for (let i = 0; i < nextKids.length; i++) {
        patchNode(liveKids[i], prevKids[i], nextKids[i], result);
    }
}

/**
 * Put attributes other code writes on the live nodes (hover and pressed colours,
 * a colour made concrete for anime.js) back to their generated values, as replacing
 * the nodes did on every changed render. The card's own setup runs after the render
 * and writes them again where it still applies.
 * @param {Node} live
 * @param {Node} next
 * @param {string[]} names
 */
function resetAttributes(live, next, names) {
    if (live.nodeType !== Node.ELEMENT_NODE || next.nodeType !== Node.ELEMENT_NODE || live.nodeName !== next.nodeName) return;
    const liveEl = /** @type {Element} */ (live);
    const nextEl = /** @type {Element} */ (next);
    for (const name of names) {
        const value = nextEl.getAttribute(name);
        if (value !== null && liveEl.getAttribute(name) !== value) liveEl.setAttribute(name, value);
    }
    const liveKids = liveEl.childNodes;
    const nextKids = nextEl.childNodes;
    // Children the page added (a texture canvas) are not the string's: stop there
    if (liveKids.length !== nextKids.length) return;
    for (let i = 0; i < nextKids.length; i++) resetAttributes(liveKids[i], nextKids[i], names);
}

class MorphMarkupDirective extends Directive {
    /** @param {import('lit/directive.js').PartInfo} partInfo */
    constructor(partInfo) {
        super(partInfo);
        if (partInfo.type !== PartType.CHILD) {
            throw new Error('morphMarkup() can only be used in child position');
        }
        /** @type {string|null} the string on the page */
        this._markup = null;
        /** @type {DocumentFragment|null} that string's inert tree */
        this._tree = null;
        /** @type {Node|null} first node this directive put on the page */
        this._first = null;
    }

    /**
     * @param {string} _markup
     * @param {MorphOptions|null} [_options]
     */
    render(_markup, _options = null) {
        return noChange;
    }

    /**
     * @param {import('lit').ChildPart} part
     * @param {[string, (MorphOptions|null)?]} args
     */
    update(part, [markup, options = null]) {
        const onReplace = options?.onReplace ?? null;
        const reset = options?.resetAttributes ?? null;
        const text = markup == null ? '' : String(markup);
        if (text === this._markup && this._tree) return noChange;
        // a changed string replaces what replacing the nodes used to: let the card put
        // back what finished animations left on them first
        if (this._tree) options?.beforeChange?.();

        const template = document.createElement('template');
        // trusted-markup: the caller's generated string (same contract as unsafeHTML(), see morphMarkup())
        template.innerHTML = text;
        const next = template.content;

        const live = this._liveNodes(part);
        const prev = this._tree;
        if (prev && live && live.length === prev.childNodes.length && prev.childNodes.length === next.childNodes.length) {
            const result = { replaced: false };
            for (let i = 0; i < live.length; i++) {
                patchNode(live[i], prev.childNodes[i], next.childNodes[i], result);
            }
            this._markup = text;
            this._tree = next;
            const nowLive = this._liveNodes(part, false) ?? [];
            this._first = nowLive[0] ?? null;
            if (reset?.length) {
                for (let i = 0; i < nowLive.length && i < next.childNodes.length; i++) {
                    resetAttributes(nowLive[i], next.childNodes[i], reset);
                }
            }
            if (result.replaced) onReplace?.();
            return noChange;
        }

        // First render, or the page no longer holds what this directive put there
        const fragment = document.importNode(next, true);
        this._markup = text;
        this._tree = next;
        this._first = fragment.firstChild;
        if (prev) onReplace?.();
        return fragment;
    }

    /**
     * The nodes between the part's markers, when they are still this directive's.
     * @param {import('lit').ChildPart} part
     * @param {boolean} [checkFirst] - false right after a patch (the first node may be new)
     * @returns {ChildNode[]|null}
     */
    _liveNodes(part, checkFirst = true) {
        const start = part.startNode;
        if (!start || !this._tree) return null;
        const end = part.endNode;
        /** @type {ChildNode[]} */
        const nodes = [];
        for (let node = start.nextSibling; node && node !== end; node = node.nextSibling) nodes.push(node);
        if (checkFirst && this._first && nodes[0] !== this._first) return null;
        return nodes;
    }
}

/**
 * @typedef {Object} MorphOptions
 * @property {(() => void)|null} [onReplace] - Called when nodes were replaced instead of
 *   patched (never for the first render): handlers on them are gone
 * @property {(() => void)|null} [beforeChange] - Called before a changed string is applied
 *   (never for the first render), while the nodes still hold the old render
 * @property {string[]|null} [resetAttributes] - Attributes other code writes on the live
 *   nodes; each changed render puts them back to their generated values first
 */

const morphDirective = directive(MorphMarkupDirective);

/**
 * Render generated markup, keeping the nodes of the previous render where the
 * string's structure is the same (see the module comment).
 *
 * @param {string} markup - The generated SVG/HTML string. Same contract as unsafeHTML(): markup
 *   LCARdS generated, with user text escaped and user SVG through sanitizeSvg(); never a raw
 *   config or entity string
 * @param {MorphOptions|null} [options]
 * @returns {unknown} A Lit directive result for a child expression
 */
export function morphMarkup(markup, options = null) {
    // trusted-markup: the caller's generated string (the contract above)
    return MORPH_ENABLED ? morphDirective(markup, options) : unsafeHTML(markup);
}
