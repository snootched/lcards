/**
 * @fileoverview CoreValidationService - Unified validation system for LCARdS core infrastructure
 *
 * Comprehensive validation service that consolidates:
 * - Schema-based structural validation
 * - Token reference validation
 * - Data source validation
 * - Value type/range validation
 * - User-friendly error messages with suggestions
 *
 * This is the singleton validation service used by all LCARdS cards.
 * Migrated from MSD-specific validation to core singleton architecture.
 *
 * @module core/validation-service
 */

import { lcardsLog } from '../../utils/lcards-logging.js';
import { hassStatesLoaded } from '../../utils/hass-states.js';
import { TokenValidator } from './TokenValidator.js';
import { DataSourceValidator } from './DataSourceValidator.js';
import { ErrorFormatter } from './ErrorFormatter.js';
import { isTemplateString } from '../../utils/template-string.js';
import { CARD_PLUMBING_KEYS } from '../../cards/schemas/card-plumbing.js';

/** Config keys whose value is an entity ID, or a list of them. */
const ENTITY_KEYS = new Set(['entity', 'entity_id', 'entities']);
const ENTITY_ID_RE = /^[a-zA-Z_][a-zA-Z0-9_]*\.[a-zA-Z0-9_]+$/;

/**
 * Legacy CoreSchemaRegistry for backward compatibility
 * Holds common card-config validation schemas
 */
class CoreSchemaRegistry {
  constructor() {
    this.schemas = new Map();
    this._initializeCommonSchemas();
  }

  /**
   * Initialize common validation schemas
   * @private
   */
  _initializeCommonSchemas() {
    // Basic card configuration schema
    this.schemas.set('card-config', {
      type: 'object',
      properties: {
        type: { type: 'string', required: true },
        entity: { type: 'string', pattern: /^[a-zA-Z_][a-zA-Z0-9_]*\.[a-zA-Z0-9_]+$/ },
        name: { type: 'string' },
        icon: { type: 'string' },
        show_name: { type: 'boolean' },
        show_icon: { type: 'boolean' },
        tap_action: { type: 'object' },
        hold_action: { type: 'object' }
      }
    });

    // Entity reference validation
    this.schemas.set('entity-reference', {
      type: 'string',
      pattern: /^[a-zA-Z_][a-zA-Z0-9_]*\.[a-zA-Z0-9_]+$/,
      errorMessage: 'Entity ID must follow format: domain.entity_id'
    });

    // Action configuration validation
    this.schemas.set('action-config', {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['more-info', 'toggle', 'call-service', 'perform-action', 'navigate', 'url', 'assist', 'none'],
          required: true
        },
        service: { type: 'string' },
        perform_action: { type: 'string' },
        service_data: { type: 'object' },
        data: { type: 'object' },
        target: { type: 'object' },
        navigation_path: { type: 'string' },
        url_path: { type: 'string' },
        pipeline_id: { type: 'string' },
        start_listening: { type: 'boolean' },
        navigation_replace: { type: 'boolean' },
        confirmation: { type: ['boolean', 'object'] }
      }
    });

    // Position/coordinate validation
    this.schemas.set('position', {
      type: 'array',
      minItems: 2,
      maxItems: 2,
      items: { type: 'number' }
    });

    // Size validation
    this.schemas.set('size', {
      type: 'array',
      minItems: 2,
      maxItems: 2,
      items: { type: 'number', minimum: 0 }
    });
  }

  /**
   * Get schema by name
   * @param {string} schemaName - Schema identifier
   * @returns {Object|null} Schema definition or null if not found
   */
  getSchema(schemaName) {
    return this.schemas.get(schemaName) || null;
  }

  /**
   * Register a custom schema
   * @param {string} name - Schema name
   * @param {Object} schema - Schema definition
   */
  registerSchema(name, schema) {
    this.schemas.set(name, schema);
    lcardsLog.debug(`[CoreSchemaRegistry] Registered schema: ${name}`);
  }

  /**
   * List available schemas
   * @returns {Array<string>} Array of schema names
   */
  listSchemas() {
    return Array.from(this.schemas.keys());
  }
}

/**
 * Core error formatter for user-friendly validation messages
 */
class CoreErrorFormatter {
  constructor() {
    this.templates = {
      required_field: 'Required field "{field}" is missing',
      invalid_type: 'Field "{field}" must be {expected}, got {actual}',
      invalid_format: 'Field "{field}" has invalid format',
      invalid_enum: 'Field "{field}" must be one of: {validValues}',
      out_of_range: 'Field "{field}" value {value} is out of valid range',
      invalid_entity: 'Entity ID "{entity}" is not valid (use format: domain.entity_id)',
      missing_entity: 'Entity "{entity}" not found in Home Assistant',
      invalid_service: 'Service "{service}" not found or not callable'
    };

    this.suggestions = {
      required_field: 'Add the "{field}" field to your configuration',
      invalid_type: 'Change "{field}" to be {expected} type',
      invalid_format: 'Check the format of "{field}"',
      invalid_enum: 'Use one of these values for "{field}": {validValues}',
      out_of_range: 'Use a valid value for "{field}"',
      invalid_entity: 'Check the entity ID format (e.g., "light.living_room")',
      missing_entity: 'Verify the entity exists in Home Assistant',
      invalid_service: 'Check available services in Developer Tools'
    };
  }

  /**
   * Format validation error into user-friendly message
   * @param {Object} error - Error object
   * @returns {Object} Formatted error with message and suggestion
   */
  formatError(error) {
    const template = this.templates[error.type] || 'Validation error: {message}';
    const suggestionTemplate = this.suggestions[error.type] || 'Check your configuration';

    // the fallback template names {message}, which lives on the error, not its context
    const vars = { message: error.message, ...(error.context || {}) };
    // (an entity that is not there is said once per card: how many more of its fields name it)
    const more = error.type === 'missing_entity' ? Number(error.context?.more) || 0 : 0;
    const message = this._interpolateTemplate(template, vars) + (more ? ` (named in ${more} more ${more === 1 ? 'place' : 'places'} of this card)` : '');
    const suggestion = this._interpolateTemplate(suggestionTemplate, vars);

    return {
      ...error,
      formattedMessage: message,
      suggestion,
      severity: error.severity || 'error'
    };
  }

  /**
   * Interpolate template with context values
   * @private
   */
  _interpolateTemplate(template, context) {
    return template.replace(/\{(\w+)\}/g, (match, key) => {
      return context[key] !== undefined ? context[key] : match;
    });
  }
}

/**
 * CoreValidationService - Central validation coordinator for shared core infrastructure
 *
 * Provides essential validation capabilities for all LCARdS card types including
 * configuration validation, entity checking, and error reporting.
 */
export class CoreValidationService {
  /** Most validation results kept (least recently used dropped first). */
  static MAX_CACHED = 500;

  constructor(config = {}) {
    // Configuration
    this.config = {
      validateEntities: true,     // Check entity existence in HASS
      cacheResults: true,         // Cache validation results
      debug: false,               // Enable debug logging
      validateTokens: true,       // Validate theme tokens
      validateDataSources: true,  // Validate data source references
      stopOnError: false,         // Stop on first error in batch validation
      ...config
    };

    // Components
    this.schemaRegistry = new CoreSchemaRegistry();
    this.errorFormatter = new CoreErrorFormatter();

    // State
    this.initialized = false;
    this.hass = null;

    // Caching. Results are kept for the most recent MAX_CACHED keys (least recently
    // used first out): every config a card validates is a new key, so an unbounded cache
    // grew with every dashboard opened and crashed long-lived tabs.
    this.validationCache = new Map();
    this.entityCache = new Map();
    /** Short ids for inline schema objects (their JSON was megabytes per cache key). */
    this._schemaIds = new WeakMap();
    this._schemaSeq = 0;

    // Statistics
    this.stats = {
      validationsPerformed: 0,
      errorsFound: 0,
      warningsFound: 0,
      cacheHits: 0,
      entityChecks: 0
    };

    lcardsLog.debug('[CoreValidationService] 🔍 Core validation service created');
  }

  /**
   * Initialize validation service
   * @param {Object} hass - Home Assistant instance (optional)
   * @returns {Promise<void>}
   */
  async initialize(hass = null) {
    lcardsLog.debug('[CoreValidationService] 🚀 Initializing core validation system');

    try {
      this.hass = hass;
      this.initialized = true;

      lcardsLog.debug('[CoreValidationService] ✅ Core validation system initialized:', {
        hasHASS: !!this.hass,
        schemaCount: this.schemaRegistry.listSchemas().length,
        validateEntities: this.config.validateEntities
      });

    } catch (error) {
      lcardsLog.error('[CoreValidationService] ❌ Validation system initialization failed:', error);
      throw error;
    }
  }

  /**
   * Validate an object against a schema
   * @param {Object} data - Data to validate
   * @param {string|Object} schema - Schema name or schema object
   * @param {Object<string, any>} [context] - Validation context (also part of the cache key)
   * @returns {Object} Validation result
   */
  validate(data, schema, context = {}) {
    this.stats.validationsPerformed++;

    // Generate cache key
    const cacheKey = this._generateCacheKey(data, schema, context);

    // Check cache
    if (this.config.cacheResults && this.validationCache.has(cacheKey)) {
      this.stats.cacheHits++;
      const hit = this.validationCache.get(cacheKey);
      // most recently used last (Map keeps insertion order)
      this.validationCache.delete(cacheKey);
      this.validationCache.set(cacheKey, hit);
      return hit;
    }

    const result = {
      valid: true,
      errors: /** @type {any[]} */ ([]),
      warnings: /** @type {any[]} */ ([]),
      data,
      schema: typeof schema === 'string' ? schema : 'inline'
    };

    try {
      // Get schema definition
      const schemaDef = typeof schema === 'string'
        ? this.schemaRegistry.getSchema(schema)
        : schema;

      if (!schemaDef) {
        result.errors.push({
          type: 'schema_not_found',
          message: `Schema "${schema}" not found`,
          field: 'schema',
          context: { schema }
        });
        result.valid = false;
        this.stats.errorsFound++;
        return result;
      }

      // Perform validation
      this._validateAgainstSchema(data, schemaDef, result, '');

      // Entity validation (if enabled and HASS available)
      if (this.config.validateEntities && this.hass) {
        this._validateEntities(data, result, context);
      }

      // Determine final validity (warnings never make a result invalid)
      result.valid = result.errors.length === 0;

      // Update statistics
      if (!result.valid) this.stats.errorsFound++;
      if (result.warnings.length > 0) this.stats.warningsFound++;

      // Format errors for user-friendly display
      result.errors = result.errors.map(error => this.errorFormatter.formatError(error));
      result.warnings = result.warnings.map(warning => this.errorFormatter.formatError(warning));

      // Cache result
      if (this.config.cacheResults) {
        this.validationCache.set(cacheKey, result);
        while (this.validationCache.size > CoreValidationService.MAX_CACHED) {
          this.validationCache.delete(this.validationCache.keys().next().value);
        }
      }

    } catch (error) {
      lcardsLog.error('[CoreValidationService] Validation error:', error);
      result.errors.push({
        type: 'validation_error',
        message: `Internal validation error: ${error.message}`,
        field: 'system',
        severity: 'error'
      });
      result.valid = false;
    }

    return result;
  }

  /**
   * Resolve the JSON-schema type name of a runtime value.
   * `typeof` alone reports 'object' for both arrays and null, which breaks
   * multi-type schemas like `type: ['string', 'array']` or `['number', 'null']`.
   * @private
   */
  _resolveActualType(data) {
    if (data === null) return 'null';
    if (Array.isArray(data)) return 'array';
    return typeof data;
  }

  /**
   * Checks whether a value's actual runtime type satisfies any of a schema's
   * expected type names, including the JSON-Schema 'integer' type — which
   * `_resolveActualType()` never produces on its own, since JS's `typeof`
   * has no distinct integer type (whole and fractional numbers are both
   * 'number'). Without this, any `type: 'integer'` field with a whole-number
   * value fails validation unconditionally (confirmed: this broke `loop: N`
   * on animation presets, and the identically-shaped `cardZIndexSchema`
   * z_index field carries the same latent bug).
   * @private
   */
  _typeMatches(actualType, expectedTypes, data) {
    if (expectedTypes.includes(actualType)) return true;
    if (actualType === 'number' && expectedTypes.includes('integer') && Number.isInteger(data)) return true;
    return false;
  }

  /**
   * Validate object against schema definition
   * @private
   */
  _validateAgainstSchema(data, schema, result, path) {
    // Handle oneOf/anyOf - try each option and succeed if any match
    if (schema.oneOf || schema.anyOf) {
      return this._validateOneOf(data, schema, result, path);
    }

    const expectedTypes = Array.isArray(schema.type) ? schema.type : [schema.type];

    if (expectedTypes.length > 1) {
      // Multi-type schema (e.g. ['string', 'array']) - dispatch based on the
      // value's actual runtime type when it's one of the allowed types, so
      // e.g. an array value routes to _validateArray instead of falling
      // through to _validatePrimitive and failing a bare `typeof` check.
      const actualType = this._resolveActualType(data);
      if (actualType === 'object' && expectedTypes.includes('object')) {
        return this._validateObject(data, schema, result, path);
      }
      if (actualType === 'array' && expectedTypes.includes('array')) {
        return this._validateArray(data, schema, result, path);
      }
      return this._validatePrimitive(data, schema, result, path);
    }

    // A branch that only names keys (`anyOf: [{ required: ['entity'] }, { required: ['key'] }]`
    // on an object) has no type of its own: it is about the object it is a branch of
    const keysOnly = schema.type === undefined && (Array.isArray(schema.required) || schema.properties)
      && data !== null && typeof data === 'object' && !Array.isArray(data);
    if (schema.type === 'object' || keysOnly) {
      this._validateObject(data, schema, result, path);
    } else if (schema.type === 'array') {
      this._validateArray(data, schema, result, path);
    } else {
      this._validatePrimitive(data, schema, result, path);
    }
  }

  /**
   * Validate oneOf/anyOf. Both pass when at least one option matches (a
   * multi-match oneOf is tolerated, which makes the two equivalent here).
   * @private
   */
  _validateOneOf(data, schema, result, path) {
    // A discriminator (`{ propertyName: 'type' }`) names the one branch to check:
    // the one whose property is that const (otherwise the first branch that
    // loosely fits would report its own warnings for another type's keys)
    const prop = schema.discriminator?.propertyName;
    if (prop && data && typeof data === 'object' && !Array.isArray(data) && data[prop] !== undefined) {
      const branch = (schema.oneOf ?? schema.anyOf).find((/** @type {any} */ o) => o?.properties?.[prop]?.const === data[prop]);
      if (branch) return this._validateAgainstSchema(data, branch, result, path);
    }
    const matchedSchemas = [];
    const options = schema.oneOf ?? schema.anyOf;
    /** @type {{valid: boolean, errors: any[], warnings: any[]}[]} */
    const optionResults = [];

    for (let i = 0; i < options.length; i++) {
      const option = options[i];
      const tempResult = { valid: true, errors: [], warnings: [] };

      this._validateAgainstSchema(data, option, tempResult, path);
      optionResults.push(tempResult);

      if (tempResult.errors.length === 0) {
        matchedSchemas.push(i);
      }
    }

    // Surface the warnings (e.g. deprecated keys) of the branch that matched,
    // and warn when that branch is itself a deprecated (legacy) form.
    if (matchedSchemas.length > 0) {
      // (of the branches that matched, the one with the fewest warnings: a missing `required` key is only
      // a warning here, so "an entity or a key" matches on its first branch with a warning about the entity)
      const best = matchedSchemas.reduce((a, b) => (optionResults[b].warnings.length < optionResults[a].warnings.length ? b : a));
      const matched = options[best];
      result.warnings.push(...optionResults[best].warnings);
      if (matched.deprecated) {
        const replacement = matched['x-replacement'];
        result.warnings.push({
          type: 'deprecated_property',
          field: path,
          message: replacement ? `Legacy format; use ${replacement}` : 'Legacy format',
          context: { field: path, replacement }
        });
      }
    }

    // oneOf requires exactly one match
    if (matchedSchemas.length === 0) {
      // Get expected types from oneOf options
      const expectedTypes = options
        .map(opt => opt.type || 'object')
        .filter((v, i, a) => a.indexOf(v) === i); // unique

      const actualType = this._resolveActualType(data);

      // Don't report as type error if the actual type is one of the expected types
      // (the real issue is likely a property/format validation failure)
      if (!this._typeMatches(actualType, expectedTypes, data)) {
        result.errors.push({
          type: 'invalid_type',
          field: path,
          message: 'Type mismatch',
          context: {
            field: path,
            expected: expectedTypes.join(' or '),
            actual: actualType
          }
        });
      } else {
        // The type fits but no option matched: report the closest option's problems
        // (fewest errors among options of the right type) as warnings. Several
        // schemas' patterns are stricter than what the cards accept (calc(),
        // clamp(), templates), so this must not block configs that work.
        // Ties prefer current (non-deprecated) forms.
        const closest = optionResults
          .map((r, i) => ({ r, option: options[i] }))
          .filter(({ option }) => this._typeMatches(actualType, [option.type || 'object'], data))
          .sort((a, b) => (a.r.errors.length - b.r.errors.length)
            || (Number(Boolean(a.option.deprecated)) - Number(Boolean(b.option.deprecated))))[0]?.r;
        result.warnings.push(...(closest?.errors ?? []));
      }
    } else if (matchedSchemas.length > 1) {
      // Multiple matches - this is technically a schema error but we'll allow it
      // and just use the first match (common in practice)
      if (this.config.debug) {
        lcardsLog.debug(`[CoreValidationService] Multiple oneOf matches at ${path}:`, matchedSchemas);
      }
    }
    // If exactly 1 match, validation passes (no error added)
  }

  /**
   * Validate object type
   * @private
   */
  _validateObject(data, schema, result, path) {
    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      result.errors.push({
        type: 'invalid_type',
        field: path || 'root',
        message: 'Expected object',
        context: {
          field: path || 'root',
          expected: 'object',
          actual: typeof data
        }
      });
      return;
    }

    // Check required properties
    if (schema.properties) {
      for (const [prop, propSchema] of Object.entries(schema.properties)) {
        const fieldPath = path ? `${path}.${prop}` : prop;

        // Nonstandard per-property `required: true`. An array-form `required`
        // on the property describes its own children, not the property itself.
        if (propSchema.required === true && !(prop in data)) {
          result.errors.push({
            type: 'required_field',
            field: fieldPath,
            message: `Required property "${prop}" is missing`,
            context: {
              field: fieldPath,
              prop
            }
          });
        } else if (prop in data) {
          // Deprecated keys still validate (old configs keep working) but say what replaces them.
          if (propSchema.deprecated) {
            const replacement = propSchema['x-replacement'];
            result.warnings.push({
              type: 'deprecated_property',
              field: fieldPath,
              message: replacement
                ? `"${prop}" is deprecated; use ${replacement}`
                : `"${prop}" is deprecated`,
              context: { field: fieldPath, prop, replacement }
            });
          }
          const effectiveSchema = propSchema.discriminatedBy
            ? this._resolveDiscriminatedSchema(propSchema, data, result, fieldPath)
            : propSchema;
          this._validateAgainstSchema(data[prop], effectiveSchema, result, fieldPath);
        }
      }
    }

    // Check the standard JSON-Schema array-form `required` (e.g. animationSchema's
    // `required: ['trigger', 'preset']`) — historically never read anywhere in this
    // validator (only the nonstandard per-property `required: true`, above, was ever
    // enforced), so this was a completely inert declaration. Surfaced as a warning,
    // not an error: enforcing it as a hard error risks newly rejecting existing saved
    // configs that have always silently lacked a "required" field without issue: a
    // flood of surprise failures is worse than a quiet, actionable warning.
    if (Array.isArray(schema.required)) {
      for (const prop of schema.required) {
        if (!(prop in data)) {
          const fieldPath = path ? `${path}.${prop}` : prop;
          result.warnings.push({
            type: 'missing_recommended_field',
            field: fieldPath,
            message: `Missing recommended property "${prop}"`,
            context: { field: fieldPath, prop }
          });
        }
      }
    }

    // Check for additional properties if additionalProperties is false (hard error)
    // or 'warn' (non-blocking) — 'warn' is for schemas where an unrecognized field is
    // a real signal worth surfacing (e.g. a stale/leftover field from switching presets)
    // but is harmless at runtime and must never block a save the way a genuine type
    // mismatch on a recognized field should.
    if ((schema.additionalProperties === false || schema.additionalProperties === 'warn') && schema.properties) {
      const allowedProps = Object.keys(schema.properties);
      const bucket = schema.additionalProperties === false ? result.errors : result.warnings;
      for (const prop of Object.keys(data)) {
        // Home Assistant's layout keys (grid_options, visibility, ...) and card-mod / UIX
        // styling are read by others, never by the card: accepted at a card's root.
        if (!path && CARD_PLUMBING_KEYS.includes(prop)) continue;
        if (!allowedProps.includes(prop)) {
          bucket.push({
            type: 'invalid_property',
            field: path ? `${path}.${prop}` : prop,
            message: `Unexpected property "${prop}"`,
            context: {
              field: path ? `${path}.${prop}` : prop,
              prop,
              allowedProperties: allowedProps
            }
          });
        }
      }
    }
  }

  /**
   * Resolves a property's effective schema when it declares `discriminatedBy`,
   * a small custom keyword (not standard JSON-Schema) that picks a sub-schema
   * based on a sibling property's value in the SAME parent object being
   * validated — e.g. an animation's `params` shape depends on its sibling
   * `preset` field. `_validateObject`'s property loop keeps `parentData` bound
   * to the whole object for its entire body, so the sibling value is already
   * available at the point `params` gets validated — no plumbing changes
   * needed anywhere else in the validator.
   *
   * The discriminator field (e.g. `preset`) must stay free-form, not an enum —
   * it's a public extension point (custom/plugin-registered presets), so an
   * unrecognized value falls back permissively (a warning, not an error)
   * rather than blocking saves.
   *
   * Shape: { field: 'preset', schemas: { pulse: {...}, draw: {...} }, default: {...} }
   * @private
   */
  _resolveDiscriminatedSchema(propSchema, parentData, result, fieldPath) {
    const { field, schemas, default: defaultSchema } = propSchema.discriminatedBy;
    const discriminatorValue = parentData ? parentData[field] : undefined;

    if (discriminatorValue !== undefined && schemas &&
        Object.prototype.hasOwnProperty.call(schemas, discriminatorValue)) {
      return schemas[discriminatorValue];
    }

    if (discriminatorValue !== undefined) {
      result.warnings.push({
        type: 'unrecognized_discriminator',
        field: fieldPath,
        message: `No params schema for ${field}="${discriminatorValue}", validated generically`,
        context: { field: fieldPath, [field]: discriminatorValue }
      });
    }
    return defaultSchema || { type: propSchema.type || 'object', additionalProperties: true };
  }

  /**
   * Validate array type
   * @private
   */
  _validateArray(data, schema, result, path) {
    if (!Array.isArray(data)) {
      result.errors.push({
        type: 'invalid_type',
        field: path,
        message: 'Expected array',
        context: {
          field: path,
          expected: 'array',
          actual: typeof data
        }
      });
      return;
    }

    // Check length constraints
    if (schema.minItems && data.length < schema.minItems) {
      result.errors.push({
        type: 'out_of_range',
        field: path,
        message: `Array too short (minimum ${schema.minItems} items)`,
        context: {
          field: path,
          value: data.length,
          min: schema.minItems
        }
      });
    }

    if (schema.maxItems && data.length > schema.maxItems) {
      result.errors.push({
        type: 'out_of_range',
        field: path,
        message: `Array too long (maximum ${schema.maxItems} items)`,
        context: {
          field: path,
          value: data.length,
          max: schema.maxItems
        }
      });
    }

    // Validate items
    if (schema.items) {
      data.forEach((item, index) => {
        const itemPath = `${path}[${index}]`;
        this._validateAgainstSchema(item, schema.items, result, itemPath);
      });
    }
  }

  /**
   * Validate primitive types
   * @private
   */
  _validatePrimitive(data, schema, result, path) {
    // Type check - handle both string and array of types
    const expectedTypes = Array.isArray(schema.type) ? schema.type : [schema.type];
    const actualType = this._resolveActualType(data);

    if (!this._typeMatches(actualType, expectedTypes, data)) {
      result.errors.push({
        type: 'invalid_type',
        field: path,
        message: `Type mismatch`,
        context: {
          field: path,
          expected: expectedTypes.join(' or '),
          actual: actualType
        }
      });
      return;
    }

    // Enum validation
    if (schema.enum && !schema.enum.includes(data)) {
      result.errors.push({
        type: 'invalid_enum',
        field: path,
        message: 'Invalid enum value',
        context: {
          field: path,
          validValues: schema.enum.join(', ')
        }
      });
    }

    // Pattern validation for strings. Template strings ([[[ js ]]], {{ jinja }},
    // {% %}, {token}) only become their real value at render time, so a pattern
    // can't judge them (documented colour templates used to warn here).
    if (schema.pattern && typeof data === 'string' && !isTemplateString(data)) {
      try {
        const pattern = typeof schema.pattern === 'string' ? new RegExp(schema.pattern) : schema.pattern;
        if (!pattern.test(data)) {
          result.errors.push({
            type: 'invalid_format',
            field: path,
            message: 'Format validation failed',
            context: { field: path, pattern: schema.pattern }
          });
        }
      } catch (error) {
        lcardsLog.warn(`[CoreValidationService] Invalid regex pattern at ${path}:`, schema.pattern, error);
      }
    }

    // Range validation for numbers
    if (typeof data === 'number') {
      if (schema.minimum !== undefined && data < schema.minimum) {
        result.errors.push({
          type: 'out_of_range',
          field: path,
          message: 'Value below minimum',
          context: { value: data, min: schema.minimum }
        });
      }
      if (schema.maximum !== undefined && data > schema.maximum) {
        result.errors.push({
          type: 'out_of_range',
          field: path,
          message: 'Value above maximum',
          context: { value: data, max: schema.maximum }
        });
      }
    }

    // Length validation for strings
    if (typeof data === 'string') {
      if (schema.minLength && data.length < schema.minLength) {
        result.errors.push({
          type: 'out_of_range',
          field: path,
          message: 'String too short',
          context: { value: data.length, min: schema.minLength }
        });
      }
      if (schema.maxLength && data.length > schema.maxLength) {
        result.errors.push({
          type: 'out_of_range',
          field: path,
          message: 'String too long',
          context: { value: data.length, max: schema.maxLength }
        });
      }
    }
  }

  /**
   * Validate entity references against HASS
   * @private
   */
  _validateEntities(data, result, context) {
    if (!this.hass || !this.hass.states) return;

    this._findEntityReferences(data, '', result);
  }

  /**
   * Find and validate entity references in data
   * @private
   */
  _findEntityReferences(obj, path, result) {
    // ✅ FIX: Skip validation for control overlay card properties
    // Nested cards (button, lcards-button, etc.) validate their own entities
    // This prevents false warnings for entities in msd.overlays[].card.*
    if (path.includes('.card.') || path.includes('.card_config.') || path.includes('.cardConfig.')) {
      lcardsLog.trace(`[CoreValidationService] Skipping entity validation for nested card property: ${path}`);
      return;
    }

    // Only known entity fields are checked. Any other string that merely looks
    // like `domain.object` (a series name such as `statistics.min`, a buffer
    // key, a dotted label) is not an entity reference.
    if (!obj || typeof obj !== 'object') return;

    for (const [key, value] of Object.entries(obj)) {
      const fieldPath = path ? `${path}.${key}` : key;

      if (ENTITY_KEYS.has(key) && (typeof value === 'string' || Array.isArray(value))) {
        const ids = typeof value === 'string' ? [[value, fieldPath]] : value.map((v, i) => [v, `${fieldPath}.${i}`]);
        for (const [id, idPath] of ids) {
          if (typeof id === 'string' && ENTITY_ID_RE.test(id)) {
            this._validateEntity(id, idPath, result);
          } else if (id && typeof id === 'object') {
            this._findEntityReferences(id, idPath, result);
          }
        }
      } else {
        this._findEntityReferences(value, fieldPath, result);
      }
    }
  }

  /**
   * Validate a single entity exists in HASS
   * @private
   */
  _validateEntity(entityId, path, result) {
    this.stats.entityChecks++;

    // Skip validation if HASS is not available or doesn't have states yet
    if (!hassStatesLoaded(this.hass)) {
      lcardsLog.trace(`[CoreValidationService] Skipping entity validation - HASS not ready (entity: ${entityId})`);
      return;
    }

    // Check cache first
    if (this.entityCache.has(entityId)) {
      const cached = this.entityCache.get(entityId);
      if (!cached.exists) this._warnMissingEntity(entityId, path, result);
      return;
    }

    // Check if entity exists in HASS
    const exists = !!this.hass.states[entityId];
    this.entityCache.set(entityId, { exists, checkedAt: Date.now() });

    if (!exists) this._warnMissingEntity(entityId, path, result);
  }

  /**
   * One warning for an entity that is not there, however many fields of the config name it:
   * the first field, and how many more (`context.more`). A map with 24 points on three
   * trackers that were gone said so 48 times.
   * @private
   */
  _warnMissingEntity(entityId, path, result) {
    const said = result.warnings.find((w) => w.type === 'missing_entity' && w.context?.entity === entityId);
    if (said) {
      said.context.more = (said.context.more ?? 0) + 1;
      return;
    }
    result.warnings.push({
      type: 'missing_entity',
      field: path,
      message: `Entity not found in Home Assistant`,
      context: { entity: entityId },
      severity: 'warning'
    });
  }

  /**
   * Generate cache key for validation result
   * @private
   */
  _generateCacheKey(data, schema, context) {
    const dataStr = JSON.stringify(data);
    // An inline schema (a card's own) is a large object: key it by identity, not its JSON
    const schemaStr = typeof schema === 'string' ? schema : this._schemaId(schema);
    const contextStr = JSON.stringify(context);
    return `${dataStr}:${schemaStr}:${contextStr}`;
  }

  /**
   * A short id for an inline schema object, the same for the same object.
   * @param {any} schema
   * @returns {string}
   */
  _schemaId(schema) {
    if (!schema || typeof schema !== 'object') return String(schema);
    let id = this._schemaIds.get(schema);
    if (!id) {
      id = `inline#${++this._schemaSeq}`;
      this._schemaIds.set(schema, id);
    }
    return id;
  }

  /**
   * Clear validation cache
   */
  clearCache() {
    this.validationCache.clear();
    this.entityCache.clear();
    lcardsLog.debug('[CoreValidationService] Cache cleared');
  }

  /**
   * Get validation statistics
   * @returns {Object} Validation statistics
   */
  getStats() {
    return { ...this.stats };
  }

  /**
   * Get debug information
   * @returns {Object} Debug info
   */
  getDebugInfo() {
    return {
      initialized: this.initialized,
      hasHASS: !!this.hass,
      config: { ...this.config },
      stats: this.getStats(),
      cacheSize: this.validationCache.size,
      entityCacheSize: this.entityCache.size,
      availableSchemas: this.schemaRegistry.listSchemas()
    };
  }

  /**
   * Update HASS instance (for consistency with other core managers)
   * @param {Object} hass - Home Assistant instance
   */
  updateHass(hass) {
    this.hass = hass;

    // Clear entity cache when HASS updates (entities may have changed)
    this.entityCache.clear();

    lcardsLog.debug('[CoreValidationService] 🔄 HASS updated, entity cache cleared');
  }

  /**
   * Destroy validation service and clean up resources
   */
  destroy() {
    this.clearCache();
    this.hass = null;
    this.initialized = false;

    lcardsLog.debug('[CoreValidationService] Destroyed');
  }

  // ============================================================================
  // MSD VALIDATION FEATURES (Consolidated from MSD ValidationService)
  // ============================================================================

  /**
   * Set ThemeManager for token validation
   *
   * @param {Object} themeManager - ThemeManager instance
   */
  setThemeManager(themeManager) {
    this.themeManager = themeManager;
    this.tokenValidator = new TokenValidator(themeManager);

    lcardsLog.debug('[CoreValidationService] ThemeManager connected for token validation');
  }

  /**
   * Set DataSourceManager for data source validation
   *
   * @param {Object} dataSourceManager - DataSourceManager instance
   */
  setDataSourceManager(dataSourceManager) {
    this.dataSourceValidator = new DataSourceValidator(dataSourceManager);
    lcardsLog.debug('[CoreValidationService] DataSourceManager connected for data source validation');
  }

  /**
   * Format validation errors for display
   *
   * @param {Object} validationResult - Result from validate()
   * @returns {string} Formatted error message
   *
   * @example
   * const result = validationService.validate(config, schema);
   * if (!result.valid) {
   *   console.error(validationService.formatErrors(result));
   * }
   */
  formatErrors(validationResult) {
    if (!this.enhancedErrorFormatter) {
      this.enhancedErrorFormatter = new ErrorFormatter();
    }
    return this.enhancedErrorFormatter.format(validationResult);
  }

  /**
   * Validate tokens in a config
   *
   * @param {Object} config - Configuration to validate
   * @param {Object} context - Validation context
   * @returns {Object} Validation result with errors and warnings
   */
  validateTokens(config, context = {}) {
    if (!this.tokenValidator) {
      return { errors: [], warnings: [] };
    }
    return this.tokenValidator.validate(config, context);
  }

  /**
   * Validate data sources in a config
   *
   * @param {Object} config - Configuration to validate
   * @param {Object} context - Validation context
   * @returns {Object} Validation result with errors and warnings
   */
  validateDataSources(config, context = {}) {
    if (!this.dataSourceValidator) {
      return { errors: [], warnings: [] };
    }
    return this.dataSourceValidator.validate(config, context);
  }

  /**
   * Enable or disable validation caching
   *
   * @param {boolean} enabled - Enable caching
   */
  setCaching(enabled) {
    this.config.cacheResults = enabled;
    if (!enabled) {
      this.clearCache();
    }
    lcardsLog.debug('[CoreValidationService] Caching:', enabled);
  }
}

// Re-export components for external use
export { TokenValidator } from './TokenValidator.js';
export { DataSourceValidator } from './DataSourceValidator.js';
export { ErrorFormatter } from './ErrorFormatter.js';