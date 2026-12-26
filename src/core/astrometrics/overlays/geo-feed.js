/**
 * The geo_location entities of a Home Assistant, for a `geo_locations` object:
 * lightning strikes, earthquakes and whatever else an integration publishes as
 * a place with a `source` (Blitzortung, USGS, GDACS, ...).
 *
 * One Jinja2 template subscription per watch (live-templates.js): Home
 * Assistant renders the list again when a geo_location entity comes, goes or
 * changes, and sends it only when it differs. Nothing here reads `hass.states`:
 * the set changes all the time, an enumeration would be the only way to follow
 * it there, and a kiosk that filters state updates never sees an entity it has
 * not been asked about by name.
 *
 * LCARdS contacts no provider: it draws what the user's integrations hold.
 *
 * @module core/astrometrics/overlays/geo-feed
 */
import { createTemplateOwner, renderLive } from '../../templates/live-templates.js';
import { lcardsLog } from '../../../utils/lcards-logging.js';

/** Most entities one object draws (its `max` is clamped to this) */
export const GEO_MOST = 1000;

/**
 * Newest first, at most `max`, of the sources in `sources` (all when empty). A row is
 * `id|lat|lon|time|source|name`; the `geo:` in front keeps Home Assistant from reading the
 * result as a number or a list. The time is the entity's own (`publication_date`, `time`, `from_date`)
 * or else when it last changed: a strike's entity is made when it struck.
 */
export const GEO_TEMPLATE = [
  "{%- set ns = namespace(rows=[]) -%}",
  "{%- for s in states.geo_location | sort(attribute='last_changed', reverse=true) -%}",
  "{%- set a = s.attributes -%}",
  "{%- if a.latitude is number and a.longitude is number and (not sources or a.source in sources) and ns.rows | length < max -%}",
  "{%- set ns.rows = ns.rows + [[s.entity_id, a.latitude, a.longitude, as_timestamp(a.publication_date | default(a.time | default(a.from_date | default(s.last_changed))), as_timestamp(s.last_changed)) | round(3), a.source | default(''), s.name | replace('|', '/') | replace('\\n', ' ')] | join('|')] -%}",
  "{%- endif -%}{%- endfor -%}",
  "geo:{{ ns.rows | join('\\n') }}"
].join('');

/**
 * @typedef {{ id: string, lat: number, lon: number, time: number, source: string, name: string }} GeoLocation
 *   `time` in seconds since 1970
 */

/**
 * The template's result as a list; rows that are not a place are left out.
 * @param {any} text
 * @returns {GeoLocation[]}
 */
export function readGeo(text) {
  const s = String(text ?? '');
  if (!s.startsWith('geo:')) return [];
  /** @type {GeoLocation[]} */
  const out = [];
  for (const row of s.slice(4).split('\n')) {
    const [id, lat, lon, time, source, ...name] = row.split('|');
    const la = Number(lat), lo = Number(lon), t = Number(time);
    if (!id || lat === '' || lon === '' || !Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90) continue;
    out.push({ id, lat: la, lon: lo, time: Number.isFinite(t) ? t : 0, source: source ?? '', name: name.join('|') });
  }
  return out;
}

/**
 * The `source` of a config as a list: one name, a list of names, nothing (every source).
 * @param {any} source
 * @returns {string[]}
 */
export function geoSources(source) {
  const list = Array.isArray(source) ? source : source === undefined || source === null || source === '' ? [] : [source];
  return [...new Set(list.map((v) => String(v).trim()).filter(Boolean))].sort();
}

/**
 * @typedef {Object} GeoFeed
 * @property {(want: { sources: string[], max: number }, onList: (list: GeoLocation[]) => void) => (() => void)} watch - follow a set; returns its stop
 * @property {() => void} [connect] - Home Assistant is (again) there: open what waited for it
 */

/**
 * The feed over a Home Assistant connection.
 * @param {() => any} hassOf
 * @returns {GeoFeed}
 */
export function createGeoFeed(hassOf) {
  /** @type {Set<() => void>} */
  const waiting = new Set();
  return {
    watch(want, onList) {
      let stopped = false, warned = false;
      /** @type {any} */
      let seen = null;
      const variables = { sources: want.sources, max: Math.min(GEO_MOST, Math.max(1, Math.round(want.max))) };
      const pull = () => {
        if (stopped) return;
        const connection = hassOf()?.connection;
        if (!connection) { waiting.add(pull); return; }
        waiting.delete(pull);
        renderLive(connection, GEO_TEMPLATE, variables, owner).then((text) => {
          if (stopped || text === seen) return;
          seen = text;
          onList(readGeo(text));
        }, (error) => {
          if (!warned) lcardsLog.warn('[Astrometrics] geo_locations: Home Assistant could not list the entities', error);
          warned = true;
        });
      };
      const owner = createTemplateOwner(pull);
      pull();
      return () => { stopped = true; waiting.delete(pull); owner.release(); };
    },
    connect() {
      for (const pull of [...waiting]) pull();
    }
  };
}
