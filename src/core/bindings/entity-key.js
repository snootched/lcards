/**
 * A card's entity from a console key (`entity_key`): the key's value is the entity
 * id, and `entity` is what the card shows while the key has no value. Pure: the card
 * base (LCARdSCard.setConfig) hands the card a config whose `entity` is already
 * the resolved id, so nothing that reads `config.entity` knows about the key.
 */

/** An entity id as Home Assistant writes one. */
const ENTITY_ID = /^[a-z0-9_]+\.[a-z0-9_]+$/;

/**
 * The key a config follows, when it can: `entity_key` and the card's `console`.
 * @param {any} config
 * @returns {{ console: string, key: string } | null}
 */
export function entityKeyOf(config) {
    const key = config?.entity_key;
    const consoleId = config?.console;
    if (typeof key !== 'string' || !key || typeof consoleId !== 'string' || !consoleId) return null;
    return { console: consoleId, key };
}

/**
 * The place a card shows the weather of (`place`, `place_key`): the id the key holds, else
 * the config's own `place`.
 * @param {any} config
 * @param {(console: string, key: string) => unknown} read - a console key's value now
 * @returns {string | null}
 */
export function placeOf(config, read) {
    const text = (/** @type {any} */ v) => (typeof v === 'string' && v ? v : null);
    const key = text(config?.place_key), consoleId = text(config?.console);
    return (key && consoleId && text(read(consoleId, key))) || text(config?.place);
}

/**
 * The entity id a config resolves to: the key's value when it is an entity id; the
 * config's own `entity` while the key has no value; none when the key holds something
 * that is not an entity id (the key says "nothing": a place with no weather entity).
 * @param {any} config
 * @param {(console: string, key: string) => unknown} read - the key's value now
 * @returns {string | undefined}
 */
export function entityFromKey(config, read) {
    const own = typeof config?.entity === 'string' && config.entity ? config.entity : undefined;
    const follows = entityKeyOf(config);
    if (!follows) return own;
    const value = read(follows.console, follows.key);
    if (typeof value === 'string' && ENTITY_ID.test(value)) return value;
    // no value at all: the card's own entity. A value that is not an entity id says there is none
    // (a place with no weather entity), as a chart's keyed source reads it (chart-sources.js)
    return value === undefined || value === null || value === '' ? own : undefined;
}

/**
 * The config a card works from: as written, with `entity` set to the resolved id
 * (or taken out when there is none). The same object when nothing changes.
 * @param {any} config
 * @param {string | undefined} entity
 * @returns {any}
 */
export function withEntity(config, entity) {
    if (config?.entity === entity) return config;
    const { entity: _written, ...rest } = config;
    return entity === undefined ? rest : { ...rest, entity };
}
