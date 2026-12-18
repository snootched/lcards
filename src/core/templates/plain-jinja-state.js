/**
 * A Jinja2 template that only reads one entity's state (`{{ states('sensor.x') }}`),
 * where a token would do: a token renders in the browser, while Jinja2 keeps a
 * render_template subscription open with Home Assistant in every tab that shows
 * the card. Shared by the config checker (info `jinja-state`) and the card
 * editor's Main Engineering > Templates tab, which offers to apply the token.
 *
 * @module core/templates/plain-jinja-state
 */

/** `{{ states('domain.object') }}`, either quote. */
const PLAIN_JINJA_STATE = /\{\{\s*states\(\s*(['"])([a-z_]+\.[a-z0-9_]+)\1\s*\)\s*\}\}/;

/** Cards whose text.<field>.content takes tokens (doc/core/templates: Where Templates Work). */
export const TOKEN_TEXT_CARDS = new Set(['lcards-button', 'lcards-elbow', 'lcards-slider']);

/**
 * Whether a config path is a text field's content (`text.<field>.content`).
 * @param {string} path
 * @returns {boolean}
 */
export function isTokenTextPath(path) {
    return /^text\.[^.[\]]+\.content$/.test(path);
}

/**
 * The token for a text value whose only Jinja2 is a plain state read, or null.
 * The card's own entity gets `{entity.state}`, another entity `{states.x.state}`,
 * which the card follows only when it is in `triggers_update`. Both show the state
 * as Home Assistant does (translated, with its unit); the field's `display_format:
 * raw` gives the plain state Jinja2 gave.
 * @param {unknown} content - The text field's content
 * @param {string} [cardEntity] - The card's `entity`
 * @returns {{expression: string, entity: string, own: boolean, token: string, replaced: string, message: string} | null}
 */
export function plainJinjaStateHint(content, cardEntity) {
    if (typeof content !== 'string' || content.includes('{%')) return null;
    if ((content.match(/\{\{/g) ?? []).length !== 1) return null;
    const match = content.match(PLAIN_JINJA_STATE);
    if (!match) return null;
    const entity = match[2];
    const own = entity === cardEntity;
    const token = own ? '{entity.state}' : `{states.${entity}.state}`;
    return {
        expression: match[0],
        entity,
        own,
        token,
        replaced: content.replace(match[0], token),
        message: `${match[0]} only reads a state: ${token} gives it in the browser, with no template subscription in each tab`
            + (own ? '' : ` (add ${entity} to triggers_update so the card follows it)`)
            + '. A token shows the state as Home Assistant does (translated, with its unit); display_format: raw gives the plain state, as Jinja2 did',
    };
}
