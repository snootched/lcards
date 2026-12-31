/**
 * Forecast Card Schema
 *
 * Read by lcards-forecast.js; what a day shows is worked out in src/forecast/forecast-model.js.
 *
 * @see doc/cards/weather-console/forecast.md
 */

import { withDynamicValues, whenSettingSchema } from './dynamic-values-schema.js';
import { scoped } from './scoped.js';
import {
    actionSchema, simpleColorSchema, cardIdSchema, tagsSchema, entitySchema, entityKeySchema, placeSchema, placeKeySchema, placeStateKeySchema,
    cardHeightSchema, cardWidthSchema, cardMinHeightSchema, cardMinWidthSchema, cardMaxHeightSchema, cardMaxWidthSchema,
    cardOverflowSchema, cardOverflowXSchema, cardOverflowYSchema, cardZIndexSchema, cardLevelProperties, triggersUpdateSchema
} from './common-schemas.js';
import { PLACE_READINGS } from '../../core/places/readings.js';
import { DAYS_MOST } from '../../forecast/forecast-model.js';

/** @param {string} label @param {string} description */
const color = (label, description) => ({ ...simpleColorSchema, description, 'x-ui-hints': { ...simpleColorSchema['x-ui-hints'], label, helper: '' } });

/** Get the forecast card's schema @returns {Object} */
export function getForecastSchema() {
    return withDynamicValues({
        type: 'object',
        properties: {
            type: { type: 'string', const: 'custom:lcards-forecast', description: 'custom:lcards-forecast' },
            entity: { ...entitySchema, description: 'A weather entity with a daily forecast', 'x-ui-hints': { label: 'Weather entity', helper: 'The weather whose days are shown', selector: { entity: { filter: { domain: 'weather' } } } } },
            entity_key: entityKeySchema,
            place: placeSchema,
            place_key: placeKeySchema,
            state_key: placeStateKeySchema,
            days: {
                type: 'integer', minimum: 1, maximum: 14,
                description: `How many days, today first: the card keeps that many columns, and a day the forecast does not reach says so. Without it: the days the forecast has, ${DAYS_MOST} at most.`,
                'x-ui-hints': { label: 'Days', helper: `Empty: the days the forecast has, ${DAYS_MOST} at most. With a number the card keeps that many columns`, selector: { number: { min: 1, max: 14, step: 1, mode: 'box' } } }
            },
            readings: {
                type: 'array',
                description: 'The readings each day has a line for, under the sky, the temperatures and the rain, in this order. One that no day of the forecast has takes no line. Where the height has no room for all of them, the first ones are drawn and one line under the days names the rest.',
                items: {
                    type: 'object',
                    properties: {
                        attribute: { type: 'string', description: 'The attribute of the daily forecast', examples: Object.keys(PLACE_READINGS) },
                        name: { type: 'string', description: 'The word before the value. Default a short name of the attribute (Wind, Humidity).' },
                        visible: {
                            anyOf: [{ type: 'boolean' }, whenSettingSchema], default: true,
                            description: 'false leaves the line out. { when: { ... } } shows it while an entity or a console key meets the condition, so a switch adds a line and takes it away.',
                            examples: [false, { when: { key: 'deck.wind_speed', state: true, default: false } }]
                        }
                    },
                    required: ['attribute'],
                    additionalProperties: false
                },
                examples: [[{ attribute: 'wind_speed' }, { attribute: 'humidity', name: 'Damp' }]]
            },
            max_readings: {
                type: 'integer', minimum: 0, maximum: 12,
                description: 'The most lines a day has: of the readings that are shown, the first ones. Without it: as many as the height has room for.',
                'x-ui-hints': { label: 'Most lines', helper: 'Empty: as many as the height has room for', selector: { number: { min: 0, max: 12, step: 1, mode: 'box' } } }
            },
            control: {
                type: 'object',
                description: 'Ties the days to a console key that holds hours from now, like the key of a timeline: the day it stands on is lit, and a tap on a day moves it there.',
                properties: {
                    key: {
                        type: 'string', pattern: '^[a-z0-9_.-]{1,64}$', examples: ['time.offset_h'],
                        description: 'The console key of the hours from now (the card needs console). A tap on a day writes 24 for each day from today, 0 for today, in place of tap_action.',
                        'x-ui-hints': { label: 'Console key of the time', helper: 'A key that holds hours from now, like time.offset_h: its day is lit, and a tap on a day moves it there', selector: { text: {} } }
                    },
                    values: scoped({ key: 'key', set: true }, {
                        type: 'object',
                        description: 'More console keys a tap on a day writes, with their values.',
                        additionalProperties: { type: ['string', 'number', 'boolean'], description: 'The value the key gets' },
                        examples: [{ 'time.span': '10d' }]
                    })
                },
                additionalProperties: false
            },
            tap_action: { ...actionSchema, description: 'What a tap on a day does (without control.key). Default more-info of the entity.' },
            hold_action: { ...actionSchema, description: 'What holding a day does' },
            double_tap_action: { ...actionSchema, description: 'What a double tap on a day does' },
            style: {
                type: 'object',
                description: 'Sizes and colours',
                properties: {
                    font_size: {
                        type: 'number', minimum: 6, default: 16,
                        description: 'Size of the text, px. The name of a day is a quarter larger, its high a little over twice as large.',
                        'x-ui-hints': { label: 'Font size', helper: 'Pixels; the names of the days and the highs grow with it', selector: { number: { min: 6, max: 60, step: 1, mode: 'box', unit_of_measurement: 'px' } } }
                    },
                    gap: {
                        type: 'number', minimum: 0, default: 6, description: 'Space between the days, px',
                        'x-ui-hints': { label: 'Gap', helper: 'Pixels between the days', selector: { number: { min: 0, max: 60, step: 1, mode: 'box', unit_of_measurement: 'px' } } }
                    },
                    colors: {
                        type: 'object',
                        description: 'The colours of its parts. What is left out takes the theme\'s.',
                        properties: {
                            day: color('Day', 'The block with a day\'s name, and the line beside a day'),
                            day_text: color('Day text', 'The name on that block'),
                            selected: color('Selected day', 'The block and the underline of the day the console key stands on'),
                            selected_text: color('Selected day text', 'The name on the selected day\'s block'),
                            text: color('Text', 'The high and the values of the readings'),
                            label: color('Labels', 'The low, the sky, the names of the readings and the freezing line'),
                            high: color('Warm end', 'The bar at the highest temperature of the days shown'),
                            low: color('Cold end', 'The bar at the lowest temperature of the days shown'),
                            rain: color('Rain', 'The rain and its bar')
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
