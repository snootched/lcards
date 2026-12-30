/**
 * @fileoverview A weather entity's forecast as a list of entries: which kinds an
 * entity offers and which entry covers a time. Pure (tests/core/forecast.test.js);
 * ForecastService holds the lists.
 *
 * Home Assistant keeps no forecast on the entity: it is subscribed to
 * (`weather/subscribe_forecast`), one list per kind. An entry has a `datetime` and
 * the fields the integration gives, named as the entity's attributes are
 * (`temperature`, `humidity`, `wind_speed`, ...), with `condition` for the state.
 *
 * @module core/services/forecast-entries
 */

/** The kinds of forecast, with the bit of `supported_features` that says an entity has it and how long an entry lasts, ms */
export const FORECAST_TYPES = /** @type {const} */ ({
    hourly: { feature: 2, step: 3_600_000 },
    twice_daily: { feature: 4, step: 12 * 3_600_000 },
    daily: { feature: 1, step: 24 * 3_600_000 },
});

/** @param {any} type @returns {type is keyof typeof FORECAST_TYPES} */
export const isForecastType = (type) => typeof type === 'string' && Object.prototype.hasOwnProperty.call(FORECAST_TYPES, type);

/**
 * The kinds of forecast an entity offers, finest first.
 * @param {any} entity - the entity's state object
 * @returns {(keyof typeof FORECAST_TYPES)[]}
 */
export function forecastTypes(entity) {
    const features = Number(entity?.attributes?.supported_features) || 0;
    return /** @type {(keyof typeof FORECAST_TYPES)[]} */ (Object.keys(FORECAST_TYPES)).filter((type) => (features & FORECAST_TYPES[type].feature) !== 0);
}

/**
 * The entry of one list that covers a time. An hourly entry covers from its time to
 * the next entry's (an hour for the last one). A daily or twice-daily entry is stamped
 * somewhere inside its period, so the nearest one counts, within half a period.
 * @param {any[] | null | undefined} list
 * @param {keyof typeof FORECAST_TYPES} type
 * @param {number} time - ms
 * @returns {any | null}
 */
export function entryAt(list, type, time) {
    if (!Array.isArray(list) || !list.length || !Number.isFinite(time) || !isForecastType(type)) return null;
    const step = FORECAST_TYPES[type].step;
    const stamped = list.map((entry) => ({ entry, t: Date.parse(entry?.datetime) })).filter((e) => Number.isFinite(e.t)).sort((a, b) => a.t - b.t);
    if (type === 'hourly') {
        for (let i = stamped.length - 1; i >= 0; i--) {
            if (time < stamped[i].t) continue;
            const end = i + 1 < stamped.length ? stamped[i + 1].t : stamped[i].t + step;
            return time < end ? stamped[i].entry : null;
        }
        return null;
    }
    let best = null;
    for (const e of stamped) if (Math.abs(e.t - time) <= step / 2 && (!best || Math.abs(e.t - time) < Math.abs(best.t - time))) best = e;
    return best?.entry ?? null;
}

/** The calendar day a time falls on, as a key @param {number} t - ms @param {boolean} [utc] - tests */
export function dayKey(t, utc = false) {
    const d = new Date(t);
    return utc ? `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}` : `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/**
 * A moment of a day counted from today: `hour` o'clock (noon by default) of the day `day` days from now's.
 * @param {number} day - 0 today, 1 tomorrow @param {number} [hour] @param {number} [now] - ms @returns {number} ms
 */
export function momentOfDay(day, hour = 12, now = Date.now()) {
    const d = new Date(now);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + day, hour).getTime();
}

/**
 * How many days from today a moment is, by the calendar (0 today, -1 yesterday).
 * @param {number} t - ms @param {number} [now] - ms @returns {number}
 */
export const daysFromToday = (t, now = Date.now()) => Math.round((momentOfDay(0, 12, t) - momentOfDay(0, 12, now)) / 86_400_000);

/**
 * The entry of a daily forecast for a day counted from today.
 * @param {any[] | null | undefined} list @param {number} day - 0 today @param {number} [now] - ms @returns {any | null}
 */
export function entryOfDay(list, day, now = Date.now()) {
    const wanted = dayKey(momentOfDay(day, 12, now));
    return (Array.isArray(list) ? list : []).find((entry) => dayKey(Date.parse(entry?.datetime)) === wanted) ?? null;
}

/**
 * The entry that covers a time, from the lists an entity has: of one kind, or with
 * `auto` the finest kind that reaches that time (hourly for the next two days or so,
 * then the day's).
 * @param {Partial<Record<keyof typeof FORECAST_TYPES, any[] | null>>} lists
 * @param {number} time - ms
 * @param {string} [type] - auto, hourly, twice_daily or daily
 * @param {number} [now] - ms; a time more than an hour before it has no forecast (a day's
 *   entry would otherwise answer for this morning: a forecast is not what happened)
 * @returns {{ entry: any, type: keyof typeof FORECAST_TYPES } | null}
 */
export function forecastAt(lists, time, type = 'auto', now = Date.now()) {
    if (!(time >= now - FORECAST_TYPES.hourly.step)) return null;
    const kinds = type === 'auto' ? /** @type {(keyof typeof FORECAST_TYPES)[]} */ (Object.keys(FORECAST_TYPES)) : isForecastType(type) ? [type] : [];
    for (const kind of kinds) {
        const entry = entryAt(lists?.[kind], kind, time);
        if (entry) return { entry, type: kind };
    }
    return null;
}

/**
 * A weather entity as it will be at a forecast entry: the entry's condition as the
 * state and its fields over the attributes, so a template that reads
 * `entity.attributes.temperature` shows the forecast, with the entity's own units and
 * name. Readings the entry does not have are taken out (they are the readings now).
 * @param {any} entity - the entity's state object now
 * @param {any | null} entry - the forecast entry, or null for none
 * @returns {any} a state object; `unavailable` with no readings when there is no entry
 */
export function forecastState(entity, entry) {
    if (!entity) return entity;
    const kept = Object.fromEntries(Object.entries(entity.attributes ?? {}).filter(([key]) => key.endsWith('_unit') || ['friendly_name', 'attribution', 'supported_features', 'icon', 'entity_picture'].includes(key)));
    if (!entry) return { ...entity, state: 'unavailable', attributes: { ...kept } };
    const { datetime, condition, ...fields } = entry;
    return { ...entity, state: condition ?? 'unknown', attributes: { ...kept, ...fields, forecast_time: datetime } };
}
