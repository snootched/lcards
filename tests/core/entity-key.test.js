/**
 * entity_key (src/core/bindings/entity-key.js): a card's entity comes from a console
 * key, and `entity` is what it shows while the key names none.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { entityKeyOf, entityFromKey, withEntity } from '../../src/core/bindings/entity-key.js';

const reader = (values) => (consoleId, key) => values[`${consoleId}/${key}`];

test('a config follows a key only with entity_key and the card\'s console', () => {
    assert.deepEqual(entityKeyOf({ console: 'weather', entity_key: 'place.weather' }), { console: 'weather', key: 'place.weather' });
    assert.equal(entityKeyOf({ entity_key: 'place.weather' }), null);
    assert.equal(entityKeyOf({ console: 'weather' }), null);
    assert.equal(entityKeyOf({ console: 'weather', entity_key: '' }), null);
    assert.equal(entityKeyOf({ console: 'weather', entity_key: 5 }), null);
    assert.equal(entityKeyOf(null), null);
});

test('the key\'s value is the entity; the card\'s own entity is the default', () => {
    const config = { console: 'weather', entity_key: 'place.weather', entity: 'weather.home' };
    assert.equal(entityFromKey(config, reader({ 'weather/place.weather': 'weather.cottage' })), 'weather.cottage');
    assert.equal(entityFromKey(config, reader({})), 'weather.home');
    // another console's key of the same name is not this card's
    assert.equal(entityFromKey(config, reader({ 'bridge/place.weather': 'weather.cottage' })), 'weather.home');
});

test('no value is the card\'s own entity; a value that is not an entity id is no entity', () => {
    const config = { console: 'weather', entity_key: 'place.weather', entity: 'weather.home' };
    for (const value of ['', null, undefined]) {
        assert.equal(entityFromKey(config, reader({ 'weather/place.weather': value })), 'weather.home', String(value));
    }
    // the key says something that is no entity (a place with no weather: "none"): the card has none, not its own
    for (const value of [5, true, 'none', 'cottage', 'Weather.Cottage', 'weather.cottage.extra', 'weather. cottage']) {
        assert.equal(entityFromKey(config, reader({ 'weather/place.weather': value })), undefined, String(value));
    }
});

test('no key value and no entity: no entity', () => {
    assert.equal(entityFromKey({ console: 'weather', entity_key: 'place.weather' }, reader({})), undefined);
    // without the key the config's entity is returned as it is
    assert.equal(entityFromKey({ entity: 'light.demo' }, reader({})), 'light.demo');
    assert.equal(entityFromKey({}, reader({})), undefined);
});

test('withEntity sets or removes entity on a copy and leaves a frozen config alone', () => {
    const config = Object.freeze({ type: 'custom:lcards-button', console: 'weather', entity_key: 'place.weather', entity: 'weather.home' });
    assert.equal(withEntity(config, 'weather.home'), config);
    const other = withEntity(config, 'weather.cottage');
    assert.equal(other.entity, 'weather.cottage');
    assert.equal(other.entity_key, 'place.weather');
    assert.equal(config.entity, 'weather.home');
    const none = withEntity(config, undefined);
    assert.equal('entity' in none, false);
    assert.equal(none.console, 'weather');
});
