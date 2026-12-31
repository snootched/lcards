/**
 * Sky Card Schema
 *
 * Read by lcards-sky.js; what it says is worked out in src/sky/sky-model.js.
 *
 * @see doc/cards/weather-console/sky.md
 */

import { withDynamicValues } from './dynamic-values-schema.js';
import {
    simpleColorSchema, cardIdSchema, tagsSchema, entitySchema, entityKeySchema, placeSchema, placeKeySchema, placeStateKeySchema,
    cardHeightSchema, cardWidthSchema, cardMinHeightSchema, cardMinWidthSchema, cardMaxHeightSchema, cardMaxWidthSchema,
    cardOverflowSchema, cardOverflowXSchema, cardOverflowYSchema, cardZIndexSchema, cardLevelProperties, triggersUpdateSchema
} from './common-schemas.js';
import { PLACE_READINGS } from '../../core/places/readings.js';
import { FACTS } from '../../sky/sky-model.js';

/** @param {string} label @param {string} description */
const color = (label, description) => ({ ...simpleColorSchema, description, 'x-ui-hints': { ...simpleColorSchema['x-ui-hints'], label, helper: '' } });

/** Get the sky card's schema @returns {Object} */
export function getSkySchema() {
    return withDynamicValues({
        type: 'object',
        properties: {
            type: { type: 'string', const: 'custom:lcards-sky', description: 'custom:lcards-sky' },
            entity: { ...entitySchema, description: 'A weather entity with an hourly forecast, for the strips and the clear hours. The sky is the one over the entity\'s own position, else over Home Assistant\'s.', 'x-ui-hints': { label: 'Weather entity', helper: 'Gives the strips their hours; the sun and the moon need none', selector: { entity: { filter: { domain: 'weather' } } } } },
            entity_key: entityKeySchema,
            place: placeSchema,
            place_key: placeKeySchema,
            state_key: placeStateKeySchema,
            cursor: {
                type: 'object',
                description: 'The line across the picture, and the day that is shown: the one it stands on, midnight to midnight.',
                properties: {
                    offset: {
                        type: 'number', default: 0,
                        description: 'Hours from now where the line stands: 0 is now, 24 this time tomorrow. Can follow a console key, so the card shows the hour and the day of a timeline.',
                        examples: [0, 24, { map_range: { key: 'time.offset_h', default: 0 } }],
                        'x-ui-hints': { label: 'Hours from now', helper: '0 stands at now. Link it to a console key to follow a timeline.', selector: { number: { mode: 'box', step: 1 } } }
                    },
                    color: color('Line', 'The line\'s colour. Default the theme\'s text colour.')
                },
                additionalProperties: false,
                examples: [{ offset: { map_range: { key: 'time.offset_h', default: 0 } } }]
            },
            readings: {
                type: 'array',
                description: 'The strips under the horizon: a reading\'s 24 hours, fuller the higher it is. Default the cloud and the UV index; an empty list has none. An hour nothing is known of is an empty frame; a reading with no hour known has no strip, and one line under the picture says so.',
                items: {
                    type: 'object',
                    properties: {
                        attribute: { type: 'string', description: 'The attribute of the hourly forecast', examples: Object.keys(PLACE_READINGS) },
                        name: { type: 'string', description: 'The word over the strip. Default a short name of the attribute (Cloud, UV index).' },
                        color: { ...simpleColorSchema, description: 'The strip\'s colour. Default style.colors.label, for the UV index style.colors.sun.' }
                    },
                    required: ['attribute'],
                    additionalProperties: false
                },
                examples: [[{ attribute: 'cloud_coverage' }, { attribute: 'precipitation_probability', name: 'Rain' }]]
            },
            facts: {
                type: 'array',
                description: 'The blocks beside the picture, in this order: daylight (how long, and how much more or less than the day before), noon (how high the sun gets, and when), moon (how much of it is lit, and when it rises or sets) and dark (the hours of the coming night that are dark with little cloud). Default all four; an empty list has none, and the picture takes the whole width.',
                items: { type: 'string', enum: [...FACTS], description: 'A block' },
                uniqueItems: true,
                examples: [['daylight', 'dark']],
                'x-ui-hints': { label: 'Blocks', helper: 'What stands beside the picture; none, and the picture takes the whole width' }
            },
            style: {
                type: 'object',
                description: 'Sizes and colours',
                properties: {
                    font_size: {
                        type: 'number', minimum: 6, default: 16,
                        description: 'Size of the text, px. The values of the blocks are over half as large again; the sun, the moon and the strips grow with it.',
                        'x-ui-hints': { label: 'Font size', helper: 'Pixels; the values, the sun and the moon grow with it', selector: { number: { min: 6, max: 60, step: 1, mode: 'box', unit_of_measurement: 'px' } } }
                    },
                    colors: {
                        type: 'object',
                        description: 'The colours of its parts. What is left out takes the theme\'s.',
                        properties: {
                            sun: color('Sun', 'The sun and its way, sunrise and sunset, and the UV strip'),
                            moon: color('Moon', 'The moon and its way'),
                            night: color('Night', 'Behind the hours of the night (thinned)'),
                            twilight: color('Twilight', 'Behind the hour before sunrise and after sunset (thinned)'),
                            fact: color('Blocks', 'Behind the name of a block'),
                            fact_text: color('Block text', 'The name on a block'),
                            selected: color('Clear night', 'Behind the name of the dark block while there are dark and clear hours'),
                            selected_text: color('Clear night text', 'The name on that block'),
                            hours: color('Hours', 'The hours under the strips'),
                            text: color('Text', 'The values and the times'),
                            label: color('Labels', 'The names of the strips, the words under the values, the horizon and the cloud strip')
                        },
                        additionalProperties: false
                    }
                },
                additionalProperties: false
            },
            id: cardIdSchema,
            tags: tagsSchema,
            triggers_update: triggersUpdateSchema,
            height: cardHeightSchema,
            width: cardWidthSchema,
            min_height: cardMinHeightSchema,
            min_width: cardMinWidthSchema,
            max_height: cardMaxHeightSchema,
            max_width: cardMaxWidthSchema,
            overflow: cardOverflowSchema,
            overflow_x: cardOverflowXSchema,
            overflow_y: cardOverflowYSchema,
            z_index: cardZIndexSchema,
            ...cardLevelProperties
        }
    });
}
