/** Points at a place of LCARdS Config (`place` on an astrometrics point): src/core/astrometrics/place-points.js */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolvePlacePoints, placeEntity, placeOfEntity, placesOf } from '../../src/core/astrometrics/place-points.js';

const LIST = {
    coast: { place: { id: 'coast', name: 'The Coast' }, position: { latitude: 49, longitude: -123, entity: 'zone.coast' }, zones: ['zone.coast', 'zone.school'] },
    city: { place: { id: 'city', name: 'City' }, position: { latitude: 43, longitude: -79, entity: null }, zones: ['zone.school', 'zone.work'] },
};
const places = { get: (/** @type {string} */ id) => LIST[id]?.place ?? null, resolve: (/** @type {string} */ id) => LIST[id] ?? null };
const at = (/** @type {any} */ config, list = places) => resolvePlacePoints(config, list).points;

test('the ids: a place\'s weather as an entity, and back', () => {
    assert.equal(placeEntity('coast'), 'weather.place_coast');
    assert.deepEqual([placeOfEntity('weather.place_coast'), placeOfEntity('weather.coast'), placeOfEntity(null)], ['coast', null, null]);
    assert.deepEqual(placesOf([{ place: 'a' }, { place: 'a' }, { place: '' }, {}, null]), ['a']);
});

test('a config without such points is the same object', () => {
    const config = { points: [{ id: 'a', xyz: [0, 0, 0] }] };
    assert.equal(resolvePlacePoints(config, places), config);
});

test('the point stands at the place and reads its weather; its own entity is kept for its actions; another position wins', () => {
    const [a, b] = at({ points: [{ id: 'a', place: 'coast', object: 'earth', entity: 'weather.mine' }, { id: 'b', place: 'coast', xyz: [1, 2, 3] }] });
    assert.deepEqual([a.latlon, a.entity, a._entity], [{ entity: 'weather.place_coast' }, 'weather.place_coast', 'weather.mine']);
    assert.deepEqual([b.latlon, b.entity, b.xyz], [undefined, 'weather.place_coast', [1, 2, 3]]);
});

test('a place that is not in the list: the point stands at its entity, or as it is written', () => {
    const points = [{ id: 'a', place: 'gone', entity: 'zone.home', object: 'earth' }, { id: 'b', place: 'gone', object: 'earth' }];
    assert.deepEqual(at({ points }), [{ ...points[0], latlon: { entity: 'zone.home' } }, points[1]]);
    assert.deepEqual(at({ points }, null)[0].latlon, { entity: 'zone.home' });
});

test('zone_radius: the place\'s own zone round the point, every other zone once with its name', () => {
    const points = at({ points: ['coast', 'city'].map((place) => ({ id: `p_${place}`, place, object: 'streets', zone_radius: true, marker: 'dot' })) });
    assert.deepEqual(points.map((/** @type {any} */ p) => p.id), ['p_coast', 'p_city', 'p_coast.school', 'p_city.work']);
    assert.deepEqual([points[0]._zone, points[1]._zone], ['zone.coast', undefined]);
    assert.deepEqual([points[2].entity, points[2].latlon, points[2].marker, points[2].zone_radius, points[2].object], ['zone.school', { entity: 'zone.school' }, 'dot', true, 'streets']);
});

test('a pointer of a point without a label says the place\'s name', () => {
    const [a, b, c] = at({ points: [{ id: 'a', place: 'coast', pointer: true }, { id: 'b', place: 'coast', pointer: true, label: 'X' }, { id: 'c', place: 'coast', pointer: { label: 'MINE' } }] });
    assert.deepEqual([a.pointer, b.pointer, c.pointer], [{ label: 'THE COAST' }, true, { label: 'MINE' }]);
});
