/**
 * @fileoverview The Places sub-tab (LCARdS Config > Weather > Places): the places every
 * weather console can show. A list, and the picked place's page: where it is, its zones, the
 * areas and labels it follows, its sources in the order they are asked, and every reading with
 * the source it comes from.
 *
 * Edits are made on a draft (PlacesService.draft()), so the page shows what they do; Save stores
 * them (administrators) and open consoles take them, Discard goes back. A draft outlives a change of
 * tab. What the page says is worked out in places-view-model.js.
 *
 * @element lcards-places-view
 * @property {any} hass
 */
import { LitElement, html, css, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { fetchLabelRegistry } from '../../utils/ha-targets.js';
import { placeId, placesFromZones, sensorsFor, placeMoves, hasWeather, NEAREST_KM, KM_PER_MILE } from '../../core/places/place-record.js';
import { showConfirmDeleteDialog, showPromptDialog } from '../../views/layout-edit-dialogs.js';
import '../../editor/components/shared/lcards-message.js';
import { READING_NAMES, FIRST_READINGS, readingLabel, placeLine, distanceLabel, sourceLine, integrationWords, readingRows, sourceOrigin, isExtra, withLink, withoutLink, withoutSource, withOrder, withReading } from './places-view-model.js';

/** @typedef {import('../../core/places/place-record.js').Place} Place */
/** @typedef {import('../../core/places/place-record.js').ResolvedPlace} ResolvedPlace */

const HOUR = 3_600_000;
/** A row that acts as a button does so on Enter and Space too @param {() => void} act */
const byKey = (act) => (/** @type {KeyboardEvent} */ e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
/** How far ahead the table looks, hours */
const AHEAD = 12;
/** Where a place can be: what has a latitude and a longitude */
const POSITION_DOMAINS = ['zone', 'person', 'device_tracker'];
const ADD = /** @type {const} */ ({
    zone: { name: 'Zone', selector: { entity: { filter: { domain: 'zone' } } }, help: 'A circle on the place\'s street map.' },
    area: { name: 'Area', selector: { area: {} }, help: 'Its sensors join the place, and so do the ones you add to the area later. Lights and switches do not.' },
    label: { name: 'Label', selector: { label: {} }, help: 'Zones, devices, sensors and areas with this label join the place, and so do the ones you label later.' },
    device: { name: 'Device', selector: { device: {} }, help: 'A garden station or a weather service, with all its sensors.' },
    entity: { name: 'Entity', selector: { entity: { filter: { domain: ['weather', 'sensor', 'binary_sensor'] } } }, help: 'A weather entity brings the sensors of its service along.' },
});

/** A draft left unsaved when the page's tab was changed: its places, and the stored ones it began from @type {{ places: Place[], base: string } | null} */
let kept = null;

export class LCARdSPlacesView extends LitElement {
    static get properties() {
        return {
            hass: { type: Object },
            _ready: { type: Boolean, state: true },
            _picked: { type: String, state: true },
            _adding: { type: String, state: true },
            _moving: { type: Boolean, state: true },
            _all: { type: Boolean, state: true },
            _open: { type: String, state: true },
            _error: { type: String, state: true },
            _saving: { type: Boolean, state: true },
            _zones: { type: Object, state: true },
            _labels: { type: Object, state: true },
        };
    }

    constructor() {
        super();
        /** @type {any} */
        this.hass = null;
        this._ready = false;
        /** The picked place's id; '' for the first */
        this._picked = '';
        /** The place whose position is being typed, with the position it had before @type {{ id: string, position: any } | null} */
        this._typing = null;
        /** The kind of link being added ('' for none), and whether the place's position is being changed */
        this._adding = '';
        this._moving = false;
        /** Whether the table shows every reading */
        this._all = false;
        /** The source whose sensors are listed */
        this._open = '';
        this._error = '';
        this._saving = false;
        /** The stored places the draft began from, as text */
        this._base = '[]';
        /** Zones ticked or unticked in the first-time list, by id (the rest are as suggested) @type {Record<string, boolean>} */
        this._zones = {};
        /** @type {Map<string, any>} label names */
        this._labels = new Map();
        /** @type {any} the places service, once loaded */
        this._stored = null;
        /** @type {any} its draft: what the page shows and edits */
        this._service = null;
        /** @type {(() => void)[]} */
        this._offs = [];
        this._followed = '';
    }

    get _admin() { return this.hass?.user?.is_admin === true; }

    connectedCallback() {
        super.connectedCallback();
        this._start();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        kept = this._ready && this._dirty ? { places: this._service.places, base: this._base } : null;
        this._offs.forEach((off) => off());
        this._offs = [];
        this._followed = '';
    }

    async _start() {
        const service = await window.lcards?.core?.placesService?.load();
        if (!service || !this.isConnected) return;
        await service.load();
        if (!this.isConnected) return;
        this._stored = service;
        this._service = service.draft();
        this._base = JSON.stringify(service.places);
        if (kept) { this._service.replace(kept.places); this._base = kept.base; kept = null; }
        const offs = [service.onChange(() => this._storedChanged()), this._service.onChange(() => this._changed())];
        this._offs.push(() => offs.forEach((off) => off()));
        this._ready = true;
        this._changed();
        if (!this.hass) return;
        this._labels = await fetchLabelRegistry(this.hass);
        // (the names of the integrations: Home Assistant loads them when a page asks)
        await this.hass.loadBackendTranslation?.('title');
        this.requestUpdate();
    }

    /** @param {Map<string, any>} changed @override */
    willUpdate(changed) {
        if (changed.has('hass') && this.hass) this._service?.updateHass(this.hass);
    }

    get _dirty() { return JSON.stringify(this._service.places) !== JSON.stringify(this._stored.places); }

    /** The stored places changed (on another page, or by Save): taken, unless there are edits here */
    _storedChanged() {
        if (JSON.stringify(this._service.places) === this._base) this._discard();
        else this.requestUpdate();
    }

    /** Back to the stored places */
    _discard() {
        this._base = JSON.stringify(this._stored.places);
        this._error = '';
        this._service.replace(this._stored.places);
        this.requestUpdate();
    }

    async _commit() {
        this._saving = true;
        const ok = await this._stored.save(this._service.places);
        this._saving = false;
        if (ok) this._discard();
        else this._error = 'The places could not be stored. Check that Home Assistant is reachable and that you are an administrator.';
    }

    /** Follow every place in the list: each shows its temperature */
    _changed() {
        const ids = this._service.places.map((/** @type {Place} */ p) => p.id).join();
        if (ids !== this._followed && this.isConnected) {
            this._followed = ids;
            this._offs.splice(1).forEach((off) => off());
            for (const p of this._service.places) this._offs.push(this._service.follow(p.id, () => this.requestUpdate()));
        }
        this.requestUpdate();
    }

    /** An edit, on the draft @param {Place[]} places */
    _edit(places) {
        this._service.replace(places);
        this.requestUpdate();
    }

    /** @param {Place} place */
    _store(place) {
        this._edit(this._service.places.map((/** @type {Place} */ p) => (p.id === place.id ? place : p)));
    }

    async _addPlace() {
        const name = await showPromptDialog({ title: 'New place', message: 'What is it called? The name shows on your consoles.', label: 'Name', confirmText: 'Create' });
        if (!name?.trim()) return;
        const id = placeId(name.trim(), new Set(this._service.places.map((/** @type {Place} */ p) => p.id)));
        const place = { id, name: name.trim(), position: null, zones: [], areas: [], labels: [], devices: [], entities: [], exclude: [], order: [], readings: {}, forecasts: {}, nearest_km: NEAREST_KM };
        this._edit([...this._service.places, place]);
        this._pick(id);
        this._moving = true;
    }

    /** @param {Place} place */
    async _rename(place) {
        const name = await showPromptDialog({ title: 'Rename place', label: 'Name', value: place.name, confirmText: 'Rename' });
        if (name?.trim() && name.trim() !== place.name) this._store({ ...place, name: name.trim() });
    }

    /** @param {Place} place */
    async _delete(place) {
        const ok = await showConfirmDeleteDialog({ title: `Delete ${place.name}?`, message: 'When you save, the place is deleted for every console that shows it. Its zones, areas, labels, devices and entities stay in Home Assistant.' });
        if (!ok) return;
        this._edit(this._service.places.filter((/** @type {Place} */ p) => p.id !== place.id));
        this._pick('');
    }

    /** @param {string} id */
    _pick(id) {
        this._picked = id;
        this._adding = '';
        this._moving = false;
        this._open = '';
    }

    _name(/** @type {string} */ entity) { return this.hass?.states?.[entity]?.attributes?.friendly_name ?? entity; }
    _integration(/** @type {string} */ id) {
        const said = id ? this.hass?.localize?.(`component.${id}.title`) : '';
        return said || integrationWords(id);
    }

    render() {
        if (!this._ready || !this.hass) return html`<ha-spinner size="small" aria-label="Loading places"></ha-spinner>`;
        const places = /** @type {Place[]} */ (this._service.places);
        const picked = places.find((p) => p.id === this._picked) ?? places[0] ?? null;
        return html`
            ${this._error ? html`<lcards-message type="error" .message=${this._error}></lcards-message>` : nothing}
            ${places.length ? nothing : this._renderZones(places)}
            ${places.length ? html`<div class="page">
                <div class="list" role="group" aria-label="Places">
                    ${repeat(places, (p) => p.id, (p) => this._renderPlace(p, p === picked))}
                    ${this._admin ? html`<div class="end"><ha-button appearance="outlined" size="s" data-action="add-place" @click=${this._addPlace}><ha-icon icon="mdi:plus" slot="start"></ha-icon>Add place</ha-button></div>` : nothing}
                    ${this._renderZones(places)}
                </div>
                ${picked ? this._renderDetail(picked) : nothing}
            </div>` : nothing}
            ${this._admin ? this._renderBar() : nothing}`;
    }

    /** Save and Discard, as the Connectivity tab has them; in view while the page scrolls */
    _renderBar() {
        const dirty = this._dirty, elsewhere = dirty && this._base !== JSON.stringify(this._stored.places);
        return html`<div class="bar" data-dirty=${dirty ? 'yes' : 'no'}>
            <span class="grow">${elsewhere ? 'The places were changed on another page meanwhile. Save keeps yours, Discard takes theirs.' : nothing}</span>
            ${dirty ? html`<span class="unsaved">Unsaved changes</span>` : nothing}
            <ha-button appearance="plain" data-action="discard" ?disabled=${this._saving || !dirty} @click=${this._discard}>Discard</ha-button>
            <ha-button variant="brand" data-action="save" ?disabled=${this._saving || !dirty} @click=${this._commit}>${this._saving ? 'Saving…' : 'Save'}</ha-button>
        </div>`;
    }

    /** The zones that are in no place yet, offered as places @param {Place[]} places */
    _renderZones(places) {
        if (!this._admin) return places.length ? nothing : html`<lcards-message type="info" message="There are no places yet. An administrator can add them here."></lcards-message>`;
        // (from the states: the home zone, and zones written in YAML, are not in the entity registry)
        const all = Object.keys(this.hass.states).filter((id) => !this.hass.entities?.[id]?.hidden);
        const offered = placesFromZones(this.hass, all.filter((id) => id.startsWith('zone.')), all.filter((id) => id.startsWith('weather.')), places);
        const own = html`<ha-button appearance="plain" size="s" data-action="add-place" @click=${this._addPlace}>Add a place by hand</ha-button>`;
        if (!offered.length) return places.length ? nothing : html`<div class="box first"><h3>No places yet</h3>${own}</div>`;
        // (once there are places, the rest of the zones is a quiet offer, nothing ticked)
        const on = (/** @type {Place} */ p) => this._zones[p.id] ?? (!places.length && p.entities.length > 0);
        const chosen = offered.filter(on);
        const list = html`
            <div class="ticks">${offered.map((p) => html`
                <label class="tick" data-zone=${p.zones[0]}>
                    <input type="checkbox" .checked=${on(p)} @change=${(/** @type {any} */ e) => { this._zones = { ...this._zones, [p.id]: e.target.checked }; }}>
                    <span class="grow">${p.name}</span>
                    <span class="hint">${p.entities.length ? `weather: ${p.entities.map((e) => this._name(e)).join(', ')}` : 'no weather entity of that name'}</span>
                </label>`)}</div>
            <div class="end">${places.length ? nothing : own}
                <ha-button size="s" data-action="make-places" ?disabled=${!chosen.length} @click=${() => { this._edit([...places, ...chosen]); this._zones = {}; }}>${chosen.length === 1 ? 'Make 1 place' : `Make ${chosen.length} places`}</ha-button></div>`;
        if (places.length) return html`<details class="box more-zones"><summary>${offered.length === 1 ? '1 more zone' : `${offered.length} more zones`}</summary>${list}</details>`;
        return html`<div class="box first">
            <h3>Start from your zones</h3>
            <p class="hint">Home Assistant has ${offered.length}. Tick the ones that are places. The weather entity beside each was found by its name, so check that it is the right one.</p>
            ${list}
        </div>`;
    }

    /** @param {Place} place @param {boolean} picked */
    _renderPlace(place, picked) {
        const resolved = this._service.resolve(place.id), now = this._service.weatherAt(place.id), near = this._service.near(place.id);
        const has = now?.state.attributes.temperature !== undefined;
        return html`<div class="place" role="button" tabindex="0" data-place=${place.id} ?data-picked=${picked} aria-pressed=${picked ? 'true' : 'false'} @click=${() => this._pick(place.id)} @keydown=${byKey(() => this._pick(place.id))}>
            <span class="grow"><span class="name">${place.name}</span><span class="hint">${placeLine(resolved, near, this._miles)}</span></span>
            ${has ? html`<span class="value">${readingLabel('temperature', now.state.attributes, this.hass.locale?.language)}</span>` : near || resolved?.sources.length ? html`<span class="value">-</span>` : html`<span class="ask">Add a source</span>`}
        </div>`;
    }

    /** @param {Place} place */
    _renderDetail(place) {
        const resolved = /** @type {ResolvedPlace | null} */ (this._service.resolve(place.id));
        if (!resolved) return nothing;
        const admin = this._admin;
        const follows = [...place.areas.map((id) => ({ kind: /** @type {const} */ ('area'), id, icon: 'mdi:texture-box', name: this.hass.areas?.[id]?.name ?? id })), ...place.labels.map((id) => ({ kind: /** @type {const} */ ('label'), id, icon: 'mdi:label-outline', name: this._labels.get(id)?.name ?? id }))];
        const at = resolved.position?.entity ?? null, near = this._service.near(place.id);
        return html`<div class="detail" data-detail=${place.id}>
            <div class="head">
                <span class="title">${place.name}</span>
                ${admin ? html`
                    <ha-icon-button data-action="rename" .label=${'Rename'} @click=${() => this._rename(place)}><ha-icon icon="mdi:pencil-outline"></ha-icon></ha-icon-button>
                    <ha-icon-button data-action="delete" .label=${'Delete'} @click=${() => this._delete(place)}><ha-icon icon="mdi:delete-outline"></ha-icon></ha-icon-button>` : nothing}
                <span class="where">${this._where(place, resolved)}${admin ? html` · <ha-button class="link" appearance="plain" size="s" data-action="move" aria-expanded=${this._moving ? 'true' : 'false'} @click=${() => { this._moving = !this._moving; }}>${this._moving ? 'done' : resolved.position ? 'change' : 'set'}</ha-button>` : nothing}</span>
            </div>
            ${this._moving && admin ? this._renderPosition(place) : nothing}
            ${placeMoves(place) ? this._renderMoves(place, resolved) : nothing}

            ${resolved.zones.length ? html`<h3>Zones on its map</h3>
                ${resolved.zones.map((id) => html`<div class="row" data-zone=${id}>
                    <ha-icon icon=${id === at ? 'mdi:map-marker-radius' : 'mdi:circle-outline'}></ha-icon>
                    <span class="grow"><span>${this._name(id)}</span><span class="hint">zone${this._radius(id)}</span></span>
                    ${id === at ? html`<span class="hint">its position</span>` : nothing}
                    ${place.zones.includes(id) ? this._removeButton(this._name(id), () => this._store(withoutLink(place, 'zone', id))) : html`<span class="hint">by its label</span>`}
                </div>`)}` : nothing}

            ${follows.length ? html`<h3>Follows</h3>
                ${follows.map((f) => {
                    const brought = resolved.sources.filter((s) => { const o = sourceOrigin(resolved, s, this.hass); return o[f.kind] === f.id; });
                    return html`<div class="row" data-follow=${f.id}>
                        <ha-icon icon=${f.icon}></ha-icon>
                        <span class="grow"><span>${f.name}</span><span class="hint">${f.kind} · ${brought.length ? `brings ${brought.map((s) => s.name).join(', ')}` : 'no sensors yet'}</span></span>
                        <span class="hint">new ones join by themselves</span>
                        ${this._removeButton(f.name, () => this._store(withoutLink(place, f.kind, f.id)))}
                    </div>`;
                })}` : nothing}

            <h3>Weather, in this order</h3>
            ${resolved.sources.length ? this._renderSources(resolved) : html`<p class="hint">${placeMoves(place) ? 'Nothing of its own.' : 'Nothing yet.'} Link a weather entity: the sensors of its service come along.</p>`}
            ${admin ? this._renderAdd(place) : nothing}
            ${this._renderLeftOut(place)}
            ${near || resolved.sources.length ? this._renderReadings(resolved, near) : nothing}
        </div>`;
    }

    get _miles() { return this.hass?.config?.unit_system?.length === 'mi'; }

    /** What a place that follows a person or a tracker shows, and how far it looks @param {Place} place @param {ResolvedPlace} resolved */
    _renderMoves(place, resolved) {
        const who = place.position && 'entity' in place.position ? this._name(place.position.entity) : '';
        const moves = `This place moves with ${who}: the map, its layers and the alerts follow.`;
        if (hasWeather(resolved)) return html`<p class="hint" data-moves>${moves} The weather linked below stays that of its own location. Remove it to show the nearest place's weather.</p>`;
        const near = this._service.near(place.id), miles = this._miles, unit = miles ? 'mi' : 'km';
        const shows = near ? html`Its weather is that of <b>${near.name}</b>, ${distanceLabel(near.distance, miles)} away.`
            : !resolved.position ? `Its weather is that of the nearest place, once ${who} has a position.`
                : place.nearest_km ? 'No other place with weather is near enough now.' : 'It shows no weather.';
        return html`<div class="box form" data-moves>
            <p class="hint">${moves} ${shows}</p>
            ${this._admin ? html`<ha-selector data-field="nearest" .hass=${this.hass} .label=${'Show the nearest place\'s weather, up to this far away'} .helper=${'0 shows none.'} .required=${false}
                .selector=${{ number: { min: 0, max: 20000, step: 1, mode: 'box', unit_of_measurement: unit } }} .value=${Math.round(miles ? place.nearest_km / KM_PER_MILE : place.nearest_km)}
                @value-changed=${(/** @type {any} */ e) => {
                    e.stopPropagation();
                    const value = Number(e.detail.value ?? NaN);
                    if (Number.isFinite(value) && value >= 0) this._store({ ...place, nearest_km: miles ? value * KM_PER_MILE : value });
                }}></ha-selector>` : nothing}
        </div>`;
    }

    /** Where a place is, in words @param {Place} place @param {ResolvedPlace} resolved */
    _where(place, resolved) {
        const p = resolved.position;
        if (!p) return place.position && 'entity' in place.position ? `${this._name(place.position.entity)} has no position now` : 'No position yet';
        const point = `${p.latitude.toFixed(2)}, ${p.longitude.toFixed(2)}`;
        return p.entity ? html`where: ${this._name(p.entity)} <span class="hint">(${point})</span>` : html`where: ${point}`;
    }

    _radius(/** @type {string} */ id) {
        const m = Number(this.hass.states?.[id]?.attributes?.radius);
        if (!m) return '';
        const miles = this.hass.config?.unit_system?.length === 'mi';
        const number = (/** @type {number} */ v) => new Intl.NumberFormat(this.hass.locale?.language, { maximumFractionDigits: 1 }).format(v);
        return ` · ${miles ? (m < 305 ? `${number(Math.round(m / 0.3048))} ft` : `${number(m / 1609.344)} mi`) : m < 1000 ? `${number(m)} m` : `${number(m / 1000)} km`} round`;
    }

    _removeButton(/** @type {string} */ name, /** @type {() => void} */ remove) {
        return this._admin ? html`<ha-icon-button data-action="remove" .label=${`Remove ${name}`} @click=${remove}><ha-icon icon="mdi:close"></ha-icon></ha-icon-button>` : nothing;
    }

    /** @param {Place} place */
    _renderPosition(place) {
        const typed = place.position && 'latitude' in place.position ? place.position : null;
        const point = (/** @type {'latitude' | 'longitude'} */ key, /** @type {any} */ e) => {
            const value = e.detail.value === undefined || e.detail.value === '' ? NaN : Number(e.detail.value);
            const now = this._service.resolve(place.id)?.position;
            const next = { latitude: typed?.latitude ?? now?.latitude ?? 0, longitude: typed?.longitude ?? now?.longitude ?? 0, [key]: value };
            // (what the place had before the typing: "12" on the way to "123" is a valid latitude, and a value
            // that is refused must not leave it behind)
            if (this._typing?.id !== place.id) this._typing = { id: place.id, position: place.position };
            const fits = Number.isFinite(value) && Math.abs(next.latitude) <= 90 && Math.abs(next.longitude) <= 180;
            this._store({ ...place, position: fits ? next : this._typing.position });
        };
        const shown = typed ?? this._service.resolve(place.id)?.position;
        return html`<div class="box form" data-form="position">
            <ha-selector .hass=${this.hass} .label=${'Follow a zone, a person or a tracker'} .required=${false}
                .selector=${{ entity: { filter: { domain: POSITION_DOMAINS } } }}
                .value=${place.position && 'entity' in place.position ? place.position.entity : undefined}
                @value-changed=${(/** @type {any} */ e) => {
                    e.stopPropagation();
                    const id = e.detail.value;
                    // (a zone the place follows is on its map as well)
                    this._store(id ? { ...(id.startsWith('zone.') ? withLink(place, 'zone', id) : place), position: { entity: id } } : { ...place, position: null });
                }}></ha-selector>
            <div class="pair" @focusout=${() => { this._typing = null; }}>
                <ha-selector .hass=${this.hass} .label=${'Or type a latitude'} .required=${false} .selector=${{ number: { min: -90, max: 90, step: 'any', mode: 'box' } }} .value=${shown?.latitude} @value-changed=${(/** @type {any} */ e) => { e.stopPropagation(); point('latitude', e); }}></ha-selector>
                <ha-selector .hass=${this.hass} .label=${'and a longitude'} .required=${false} .selector=${{ number: { min: -180, max: 180, step: 'any', mode: 'box' } }} .value=${shown?.longitude} @value-changed=${(/** @type {any} */ e) => { e.stopPropagation(); point('longitude', e); }}></ha-selector>
            </div>
        </div>`;
    }

    /** @param {Place} place */
    _renderAdd(place) {
        const adding = /** @type {keyof typeof ADD | ''} */ (this._adding);
        return html`<div class="adds">${Object.entries(ADD).map(([kind, a]) => html`<ha-button size="s" appearance=${adding === kind ? 'filled' : 'outlined'} data-add=${kind} @click=${() => { this._adding = adding === kind ? '' : kind; }}><ha-icon icon="mdi:plus" slot="start"></ha-icon>${a.name}</ha-button>`)}</div>
            ${adding ? html`<div class="box form" data-form="add">
                <ha-selector .hass=${this.hass} .label=${ADD[adding].name} .required=${false} .selector=${ADD[adding].selector} .value=${undefined}
                    @value-changed=${(/** @type {any} */ e) => {
                        e.stopPropagation();
                        const id = Array.isArray(e.detail.value) ? e.detail.value[0] : e.detail.value;
                        if (!id) return;
                        this._adding = '';
                        this._store(withLink(place, adding, id));
                    }}></ha-selector>
                <span class="hint">${ADD[adding].help}</span>
            </div>` : nothing}`;
    }

    /** @param {ResolvedPlace} resolved */
    _renderSources(resolved) {
        const { place, sources } = resolved, many = sources.length > 1 && this._admin;
        return html`<ha-sortable handle-selector=".grip" draggable-selector=".source" .disabled=${!many}
            @item-moved=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); this._store(withOrder(resolved, e.detail.oldIndex, e.detail.newIndex)); }}>
            <div class="sources">${repeat(sources, (s) => s.id, (s, i) => {
                const origin = sourceOrigin(resolved, s, this.hass), open = this._open === s.id;
                const toggle = () => { this._open = open ? '' : s.id; };
                const how = origin.linked ? '' : origin.area ? `with ${this.hass.areas?.[origin.area]?.name ?? origin.area}` : origin.label ? `with the label ${this._labels.get(origin.label)?.name ?? origin.label}` : '';
                const entities = [...(s.weather ? [s.weather] : []), ...Object.keys(s.readings).flatMap((r) => sensorsFor(s, r)), ...s.others];
                const reads = Object.fromEntries(Object.keys(s.readings).flatMap((r) => sensorsFor(s, r).map((e) => [e, READING_NAMES[r]])));
                return html`<div class="source" data-source=${s.id}>
                    <div class="row">
                        ${many ? html`<ha-icon class="grip" icon="mdi:drag-vertical" title="Drag to change the order"></ha-icon>` : nothing}
                        <span class="number">${i + 1}</span>
                        <div class="grow open" role="button" tabindex="0" aria-expanded=${open ? 'true' : 'false'} @click=${toggle} @keydown=${byKey(toggle)}><span>${s.name}</span><span class="hint">${sourceLine(s, this._integration(s.integration))}</span></div>
                        <span class="hint">${how}</span>
                        ${origin.linked ? this._removeButton(s.name, () => this._store(withoutSource(place, s, this.hass))) : nothing}
                        <ha-icon-button class="chevron" .label=${open ? `Hide the sensors of ${s.name}` : `Show the sensors of ${s.name}`} @click=${toggle}><ha-icon icon=${open ? 'mdi:chevron-up' : 'mdi:chevron-down'}></ha-icon></ha-icon-button>
                    </div>
                    ${open ? html`<div class="sensors">${entities.map((id) => {
                        // (what is none of the readings: one's own sensor always has a tile, a service's extra when it is asked for)
                        const extra = isExtra(s, id), tile = !extra || place.entities.includes(id);
                        return html`<div class="sensor" data-entity=${id}>
                        <span class="grow">${this._name(id)}</span>
                        <span class="hint">${id === s.weather ? 'weather and forecast' : reads[id] ?? (tile ? 'a tile at Local' : 'not shown')}</span>
                        ${extra && this._admin ? html`<ha-button class="link" appearance="plain" size="s" data-tile=${tile ? 'on' : 'off'} @click=${() => this._store(tile ? withoutLink(place, 'entity', id) : withLink(place, 'entity', id))}>${tile ? 'remove the tile' : 'add a tile'}</ha-button>` : nothing}
                        ${this._admin ? html`<ha-button class="link" appearance="plain" size="s" @click=${() => this._store({ ...place, exclude: [...place.exclude, id] })}>leave out</ha-button>` : nothing}
                    </div>`; })}</div>` : nothing}
                </div>`;
            })}</div>
        </ha-sortable>`;
    }

    /** @param {Place} place */
    _renderLeftOut(place) {
        if (!place.exclude.length) return nothing;
        return html`<div class="hint left-out">Left out: ${place.exclude.map((id, i) => html`${i ? ', ' : ''}${this._name(id)}${this._admin ? html` <ha-button class="link" appearance="plain" size="s" data-back=${id} @click=${() => this._store({ ...place, exclude: place.exclude.filter((e) => e !== id) })}>take back</ha-button>` : nothing}`)}</div>`;
    }

    /**
     * What consoles show: every reading now and ahead, with its source
     * @param {ResolvedPlace} own @param {{ id: string } | null} near - the other place whose weather it is: its sources are chosen there
     */
    _renderReadings(own, near) {
        const id = own.place.id, resolved = /** @type {ResolvedPlace} */ (near ? this._service.resolve(near.id) : own), admin = this._admin && !near;
        const language = this.hass.locale?.language;
        const now = this._service.weatherAt(id), ahead = this._service.weatherAt(id, Date.now() + AHEAD * HOUR);
        const rows = readingRows(resolved, now, ahead, this.hass.states, this._service.forecastSources(id)), shown = this._all ? rows : rows.slice(0, FIRST_READINGS);
        const nameOf = (/** @type {string | null} */ s) => { const source = resolved.sources.find((x) => x.id === s); return source ? this._integration(source.integration) || source.name : ''; };
        // (two sources of one integration are told apart by their own names)
        const label = (/** @type {string | null} */ s) => { const name = nameOf(s); return resolved.sources.filter((x) => nameOf(x.id) === name).length > 1 ? resolved.sources.find((x) => x.id === s)?.name ?? '' : name; };
        // (a column's source: a choice where several sources have the reading, else its name)
        const cell = (/** @type {ReturnType<typeof readingRows>[number]} */ r, /** @type {'readings' | 'forecasts'} */ which) => {
            const ahead = which === 'forecasts', choices = ahead ? r.choicesAhead : r.choices, from = ahead ? r.fromAhead : r.from;
            const own = choices.find((s) => s.id === resolved.place[which][r.reading])?.id ?? null;
            if (choices.length < 2 || !admin) return from ? label(from) : html`<span class="hint">${choices.length ? (ahead ? 'not for this hour' : 'not reported now') : ahead ? 'no forecast' : '-'}</span>`;
            const picked = own ?? from ?? choices[0].id;
            const what = `${ahead ? 'Forecast source' : 'Source'} of ${r.name}`;
            return html`<span class="choice"><ha-dropdown placement="bottom-start" data-choice=${which} data-value=${picked} @wa-select=${(/** @type {any} */ e) => { const to = e.detail?.item?.value; if (to && to !== picked) this._store(withReading(resolved, r.reading, to, choices, which)); }}>
                    <ha-button slot="trigger" appearance="plain" size="s" with-caret aria-label=${`${what}: ${label(picked)}`}>${label(picked)}</ha-button>
                    ${choices.map((s) => html`<ha-dropdown-item value=${s.id} .selected=${s.id === picked}>${label(s.id)}</ha-dropdown-item>`)}
                </ha-dropdown>
                ${own ? html`<ha-button class="link" appearance="plain" size="s" title="Your choice. Go back to the order of the sources" aria-label=${`${r.name}: go back to the order of the sources`} @click=${() => this._store(withReading(resolved, r.reading, null, choices, which))}>↺</ha-button>` : nothing}
                ${own && from && from !== own ? html`<span class="hint">has none, so ${label(from)}</span>` : nothing}</span>`;
        };
        return html`<h3>What the consoles will show</h3>
            <table>
                <thead><tr><th>Reading</th><th>Now</th><th>From</th><th>In ${AHEAD} h</th><th>From</th></tr></thead>
                <tbody>${shown.map((r) => r.reading === 'summary' ? html`<tr data-reading="summary"><td>${r.name}</td><td class="words" colspan="4">${readingLabel('summary', now?.state.attributes)}${r.from ? html` <span class="hint">${label(r.from)}</span>` : nothing}</td></tr>` : html`<tr data-reading=${r.reading}>
                    <td>${r.name}</td>
                    <td>${readingLabel(r.reading, now?.state.attributes, language)}</td>
                    <td>${cell(r, 'readings')}</td>
                    <td>${readingLabel(r.reading, ahead?.state.attributes, language)}</td>
                    <td>${cell(r, 'forecasts')}</td>
                </tr>`)}</tbody>
            </table>
            ${rows.length > FIRST_READINGS ? html`<ha-button class="link" appearance="plain" size="s" data-action="all-readings" @click=${() => { this._all = !this._all; }}>${this._all ? 'Fewer readings' : `${rows.length - FIRST_READINGS} more readings`}</ha-button>` : nothing}`;
    }

    static styles = css`
        :host { display: block; container: places / inline-size; }
        :host > * + * { margin-top: var(--ha-space-3); }
        [role=button] { cursor: pointer; }
        [role=button]:focus-visible { outline: var(--ha-border-width-md) solid var(--primary-color); outline-offset: 2px; border-radius: var(--ha-border-radius-sm); }
        .page { display: grid; grid-template-columns: minmax(260px, 1fr) minmax(0, 2.4fr); gap: var(--ha-space-4); align-items: start; }
        .list { display: flex; flex-direction: column; gap: var(--ha-space-2); min-width: 0; }
        .place, .detail, .box { border: var(--ha-border-width-sm) solid var(--chip-background-color, var(--divider-color)); border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg)); }
        .place { display: flex; align-items: center; gap: var(--ha-space-3); padding: var(--ha-space-3) var(--ha-space-4); }
        .place:hover { border-color: var(--primary-color); }
        .place[data-picked] { border-color: var(--primary-color); box-shadow: 0 0 0 var(--ha-border-width-sm) var(--primary-color); }
        .grow { flex: 1 1 auto; min-width: 0; }
        .place .grow > span, .row .grow > span { display: block; overflow: hidden; text-overflow: ellipsis; }
        .name, .title { font-size: var(--ha-font-size-xl); }
        .value { font-size: var(--ha-font-size-xl); white-space: nowrap; }
        .ask { color: var(--lcars-orange, var(--warning-color)); white-space: nowrap; }
        .hint { color: var(--secondary-text-color); font-size: var(--ha-font-size-s); }
        .end { display: flex; justify-content: flex-end; gap: var(--ha-space-2); }
        .detail { padding: var(--ha-space-4); min-width: 0; }
        .head { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ha-space-1); }
        .title { font-size: var(--ha-font-size-2xl); }
        .where { margin-inline-start: auto; }
        ha-icon-button { --mdc-icon-size: 20px; --ha-icon-button-size: 36px; color: var(--secondary-text-color); }
        h3 { margin: var(--ha-space-4) 0 var(--ha-space-2); font-size: var(--ha-font-size-l); font-weight: var(--ha-font-weight-medium); color: var(--primary-color); }
        p { margin: var(--ha-space-1) 0; }
        .row { display: flex; align-items: center; gap: var(--ha-space-3); min-height: var(--ha-space-12); padding: var(--ha-space-1) var(--ha-space-3); }
        .row, .sources .source { border-radius: var(--ha-border-radius-md); background: color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent)); }
        .row + .row, .source + .source { margin-top: var(--ha-space-1); }
        .source .row { background: none; }
        .row > ha-icon { flex: none; color: var(--secondary-text-color); --mdc-icon-size: 20px; }
        .grip { cursor: grab; }
        .number { flex: none; display: grid; place-items: center; width: var(--ha-space-6); height: var(--ha-space-6); border-radius: var(--ha-border-radius-circle); background: var(--chip-background-color, var(--divider-color)); }
        .sensors { padding: 0 var(--ha-space-4) var(--ha-space-3) var(--ha-space-12); }
        .sensor { display: flex; align-items: baseline; gap: var(--ha-space-3); padding: var(--ha-space-1) 0; border-top: var(--ha-border-width-sm) solid var(--divider-color); }
        /* (Home Assistant's plain button, its text where a word would stand) */
        .link, .choice ha-button { margin: -4px -13px; }
        .adds { display: flex; flex-wrap: wrap; gap: var(--ha-space-2); margin-top: var(--ha-space-3); }
        .box { padding: var(--ha-space-3) var(--ha-space-4); }
        .form { margin-top: var(--ha-space-3); }
        .form > * + * { display: grid; margin-top: var(--ha-space-3); }
        .pair { grid-template-columns: 1fr 1fr; gap: var(--ha-space-3); }
        .left-out { margin-top: var(--ha-space-2); }
        .first { max-width: 720px; }
        .first h3 { margin-top: 0; }
        .more-zones summary { cursor: pointer; color: var(--secondary-text-color); }
        .ticks { margin: var(--ha-space-2) 0 var(--ha-space-3); }
        .tick { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ha-space-1) var(--ha-space-3); padding: var(--ha-space-2) 0; border-bottom: var(--ha-border-width-sm) solid var(--divider-color); cursor: pointer; }
        .tick input { width: 18px; height: 18px; margin: 0; accent-color: var(--primary-color); }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: var(--ha-space-2) var(--ha-space-2) var(--ha-space-2) 0; text-align: start; border-bottom: var(--ha-border-width-sm) solid var(--chip-background-color, var(--divider-color)); }
        td:nth-child(2), td:nth-child(4) { white-space: nowrap; }
        th { font-weight: var(--ha-font-weight-normal); color: var(--secondary-text-color); }
        td:nth-child(3), td:nth-child(5) { color: var(--primary-color); }
        td.words { white-space: normal; }
        td .hint { color: var(--secondary-text-color); }
        .choice { display: flex; flex-wrap: wrap; align-items: center; gap: 0 var(--ha-space-2); }
        /* (the page's own margin under it is covered as well: the list's rows showed through there) */
        .bar { position: sticky; bottom: 0; box-shadow: 0 var(--ha-space-2) 0 var(--primary-background-color); z-index: 1; display: flex; flex-wrap: wrap; align-items: center; gap: var(--ha-space-2); padding: var(--ha-space-2) 0; background: var(--primary-background-color); border-top: var(--ha-border-width-sm) solid var(--chip-background-color, var(--divider-color)); }
        .unsaved { color: var(--warning-color); font-size: var(--ha-font-size-s); }
        table + .link { margin-top: var(--ha-space-2); }
        @container places (max-width: 760px) { .page { grid-template-columns: minmax(0, 1fr); } }
        @container places (max-width: 560px) { th, td { padding-inline-end: var(--ha-space-1); font-size: var(--ha-font-size-s); } .detail { padding: var(--ha-space-3); } }
    `;
}

if (!customElements.get('lcards-places-view')) customElements.define('lcards-places-view', LCARdSPlacesView);
