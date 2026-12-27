import { lcardsLog } from '../../utils/lcards-logging.js';
import { TemplateEvaluator } from './TemplateEvaluator.js';
import { TemplateDetector } from './TemplateDetector.js';
import { TemplateParser } from './TemplateParser.js';
import { consoleTokenText, consoleTokenParts } from './console-tokens.js';
import { HATemplateEvaluator } from './HATemplateEvaluator.js';
import {
    haFormatState,
    haFormatAttrValue,
    haFormatStateParts,
    haFormatAttrParts,
    joinParts,
    extractUnit
} from '../../utils/ha-entity-display.js';

/** Compiled [[[ JavaScript ]]] templates by parameter list and source (cleared when full). */
const COMPILED_TEMPLATES_MAX = 500;
/** @type {Map<string, Function>} */
const _compiledTemplates = new Map();

/**
 * LCARdSCardTemplateEvaluator - Evaluates button-card style templates
 *
 * Extracted from LCARdSCard.processTemplate()
 *
 * Supports:
 * - JavaScript templates: [[[return entity.state]]]
 * - Token templates: {entity.state}, {variables.color}
 * - Jinja2 templates: {{states('sensor.temp')}} (async via HA)
 *
 * Context requirements:
 * - entity: The Home Assistant entity object
 * - hass: The Home Assistant connection object
 * - config: Card configuration
 * - (optional) variables: Custom variables
 * - (optional) theme: Theme configuration
 *
 * @extends TemplateEvaluator
 * @module LCARdSCardTemplateEvaluator
 */
export class LCARdSCardTemplateEvaluator extends TemplateEvaluator {
  /**
   * Create LCARdS Card template evaluator
   *
   * @param {Object} context - Evaluation context
   * @param {Object} context.entity - Home Assistant entity
   * @param {Object} context.hass - Home Assistant connection
   * @param {Object} context.config - Card configuration
   * @param {Object} [context.variables] - Custom variables
   * @param {Object} [context.theme] - Theme configuration
   */
  constructor(context) {
    super(context);

    // Note: hass is optional - only required for Jinja2 templates
    // For JavaScript/Token/Datasource templates, hass is not needed
    // Warning removed as it creates noise when MSD evaluates datasources synchronously

    // Create HATemplateEvaluator for Jinja2 support
    this._haEvaluator = new HATemplateEvaluator(context);

    /**
     * Optional test for a `{token}` that is not a token: one that names a data
     * source in the legacy `{source}` form. A token it accepts is left in place for
     * the data source phase (UnifiedTemplateEvaluator sets it); without it, mixing
     * the legacy form with a real token emptied the reference.
     * @type {((token: string) => boolean) | null}
     */
    this.deferToken = null;
  }

  /**
   * Evaluate template content (synchronous - JavaScript and tokens only)
   *
   * For Jinja2 templates, use evaluateAsync() instead.
   * This method will return Jinja2 templates unchanged.
   *
   * @param {string} content - Template content to evaluate
   * @returns {string} Evaluated content
   *
   * @example
   * const evaluator = new LCARdSCardTemplateEvaluator({
   *   entity: entityObj,
   *   hass: hassObj,
   *   config: configObj
   * });
   *
   * evaluator.evaluate('[[[return entity.state]]]')
   * // => 'on'
   *
   * evaluator.evaluate('{entity.attributes.friendly_name}')
   * // => 'Living Room Light'
   */
  evaluate(content) {
    if (!this._validateContent(content)) {
      return content;
    }

    return this._safeEvaluate(() => {
      const types = TemplateDetector.detectTemplateTypes(content);

      // Quick exit if no templates
      if (!types.hasJavaScript && !types.hasTokens) {
        return content;
      }

      let result = content;

      // Process JavaScript templates first
      if (types.hasJavaScript) {
        result = this._evaluateJavaScript(result);
      }

      // Then process tokens
      if (types.hasTokens) {
        result = this._evaluateTokens(result);
      }

      this._logEvaluation(content, result, { types });

      return result;
    }, content, content);
  }

  /**
   * Evaluate template content asynchronously (supports all template types)
   *
   * Evaluates templates in order:
   * 1. JavaScript templates [[[code]]] - synchronous
   * 2. Token templates {token} - synchronous
   * 3. Jinja2 templates {{expression}} - async via Home Assistant
   *
   * @param {string} content - Template content to evaluate
   * @returns {Promise<string>} Evaluated content
   *
   * @example
   * const result = await evaluator.evaluateAsync('{{states("sensor.temp")}}°F');
   * // => '72°F'
   */
  async evaluateAsync(content) {
    if (!this._validateContent(content)) {
      return content;
    }

    const types = TemplateDetector.detectTemplateTypes(content);

    // Quick exit if no templates
    if (!types.hasJavaScript && !types.hasTokens && !types.hasJinja2) {
      return content;
    }

    let result = content;

    // Process JavaScript templates first (sync)
    if (types.hasJavaScript) {
      result = this._evaluateJavaScript(result);
    }

    // Then process tokens (sync)
    if (types.hasTokens) {
      result = this._evaluateTokens(result);
    }

    // Finally process Jinja2 templates (async)
    if (types.hasJinja2) {
      result = await this._haEvaluator.evaluate(result);
    }

    this._logEvaluation(content, result, { types, async: true });

    return result;
  }

  /**
   * Evaluate JavaScript templates [[[code]]]
   *
   * @private
   * @param {string} content - Content with JavaScript templates
   * @returns {string} Content with templates evaluated
   */
  _evaluateJavaScript(content) {
    return content.replace(/\[\[\[([\s\S]*?)\]\]\]/g, (match, code) => {
      try {
        return this._safeEvalCode(code.trim());
      } catch (error) {
        lcardsLog.warn('[LCARdSCardTemplateEvaluator] JavaScript evaluation failed:', error);
        return match; // Return original if evaluation fails
      }
    });
  }

  /**
   * Evaluate token templates {token}
   *
   * Tokens now use single braces: {entity.state}
   * Must exclude:
   * - {{jinja2}} (double braces)
   * - {datasource:...} (explicit datasource prefix)
   * - {msd.datasource} (legacy MSD datasources)
   *
   * @private
   * @param {string} content - Content with token templates
   * @returns {string} Content with tokens evaluated
   */
  _evaluateTokens(content) {
    // Match {token} but NOT:
    // - {{jinja2}} or {% jinja2 %} or {# comment #}
    // - {datasource:...} or {ds:...} (explicit datasource syntax)
    //
    // This evaluates token templates like:
    // - {entity.state}
    // - {config.name}
    // - {theme:colors.text.onDark}
    // (?<!\{) stops a match on the inner brace of {{ ... }}: without it, mixed
    // content like "{entity.state} {{ states('x') }}" lost its Jinja2 expression.
    const tokenRegex = /(?<!\{)\{(?!\{)(?!%)(?!#)(?!datasource:)(?!ds:)([^{}]+)\}/g;

    return content.replace(tokenRegex, (match, token) => {
      try {
        if (this.deferToken?.(token.trim())) return match;
        const value = this._resolveToken(token.trim());
        // Handle null/undefined/empty string - return empty string for clean UI
        if (value === null || value === undefined || value === '') {
          return '';
        }
        return String(value);
      } catch (error) {
        lcardsLog.warn('[LCARdSCardTemplateEvaluator] Token resolution failed:', error);
        return ''; // Return empty string on error instead of original template
      }
    });
  }

  /**
   * Safely evaluate JavaScript code with context
   *
   * @private
   * @param {string} code - JavaScript code to evaluate
   * @returns {string} Evaluation result
   */
  _safeEvalCode(code) {
    // Create evaluation context with safe access to required objects
    const evalContext = {
      // Card-supplied names (e.g. sky, point) first, so the standard ones win
      ...(this.context.extra && typeof this.context.extra === 'object' ? this.context.extra : {}),
      entity: this.context.entity,
      config: this.context.config,
      hass: this.context.hass,
      states: this.context.hass?.states || {},
      user: this.context.hass?.user || {},
      variables: this.context.variables || {},
      theme: this.context.theme || {},
      // Safe helper functions
      Math,
      String,
      Number,
      Boolean,
      parseFloat,
      parseInt,
      Array,
      Object,
      Date
    };

    // Create function with context variables as parameters
    // Note: Code should include 'return' statement if a value is needed
    // Compiled once per template and parameter list: a card evaluates the same few
    // templates on every state change, and compiling was the larger part of each run.
    const names = Object.keys(evalContext);
    const cacheKey = `${names.join(',')}\n${code}`;
    let func = _compiledTemplates.get(cacheKey);
    if (!func) {
      func = new Function(...names, code);
      if (_compiledTemplates.size >= COMPILED_TEMPLATES_MAX) _compiledTemplates.clear();
      _compiledTemplates.set(cacheKey, func);
    }

    // Execute with context values
    const value = func(...Object.values(evalContext));

    return value !== null && value !== undefined ? String(value) : '';
  }

  /**
   * Resolve dot-notation token path
   *
   * @private
   * @param {string} token - Token path (e.g., 'entity.state', 'variables.color')
   * @returns {*} Resolved value
   */
  _resolveToken(token) {
    // {theme:path}: the theme manager's resolver (references and computed tokens
    // resolve there, as for whole-value theme: settings), else the context's theme
    // tree. A dot-walk can't do it: "theme:colors" isn't a key.
    if (token.startsWith('theme:')) {
      const path = token.slice('theme:'.length).trim();
      const resolved = window.lcards?.core?.themeManager?.getToken?.(path);
      if (resolved !== undefined && resolved !== null) return resolved;
      let node = this.context.theme;
      for (const part of path.split('.')) node = node?.[part];
      return node ?? '';
    }

    // {console:key}: a key of the card's console (the card base follows the keys its
    // text reads and runs a template pass when one changes)
    if (token.startsWith('console:')) {
      const consoleId = this.context.config?.console;
      if (typeof consoleId !== 'string' || !consoleId) return '';
      // ({console:key:format}: the value in a format of its own, such as the moment that many hours from now)
      const { key, format } = consoleTokenParts(token.slice('console:'.length));
      return consoleTokenText(window.lcards?.core?.consoleStateService?.get?.(consoleId, key), format);
    }

    const parsed = TemplateParser.parseToken(token);
    const { parts } = parsed;

    if (parts.length === 0) {
      return null;
    }

    const displayFormat = this.context.displayFormat ?? 'friendly';
    const hass = this.context.hass;

    // states.<domain>.<object_id>.state / states.<domain>.<object_id>.attributes.<key>
    // context.states (and context.hass.states) is a flat dict keyed by the full
    // "domain.object_id" entity id — a plain segment-by-segment walk can't resolve this,
    // since the entity id itself contains the "." that separates path segments elsewhere.
    // Reconstruct the entity id from the two segments right after `states` (valid HA
    // entity ids are always exactly domain.object_id) and resolve directly, mirroring
    // the entity.state/entity.attributes.KEY display-format handling below but for an
    // explicitly-named entity instead of the card's own context.entity.
    if (parts[0] === 'states' && parts.length >= 4 && hass) {
      const entityId = `${parts[1]}.${parts[2]}`;
      const targetEntity = hass.states?.[entityId];
      if (!targetEntity) return '';

      if (parts.length === 4 && parts[3] === 'state') {
        switch (displayFormat) {
          case 'raw': return targetEntity.state;
          case 'parts': return joinParts(haFormatStateParts(hass, targetEntity));
          case 'unit': return extractUnit(haFormatStateParts(hass, targetEntity));
          case 'friendly':
          default: return haFormatState(hass, targetEntity);
        }
      }

      if (parts.length === 5 && parts[3] === 'attributes') {
        const attrKey = parts[4];
        switch (displayFormat) {
          case 'raw': return targetEntity.attributes?.[attrKey];
          case 'parts': return joinParts(haFormatAttrParts(hass, targetEntity, attrKey));
          case 'unit': return extractUnit(haFormatAttrParts(hass, targetEntity, attrKey));
          case 'friendly':
          default: return haFormatAttrValue(hass, targetEntity, attrKey);
        }
      }
      // Unrecognized states.* suffix shape — fall through to the generic walk below
      // (will resolve to '' via the null/undefined guard, same as before this fix).
    }

    // Pre-classify entity-related tokens for display_format handling
    // entity.state → state formatting
    // entity.attributes.KEY → attribute formatting
    const isEntityState = parts[0] === 'entity' && parts[1] === 'state' && parts.length === 2;
    const isEntityAttr  = parts[0] === 'entity' && parts[1] === 'attributes' && parts.length === 3;

    // entity.name: the entity's friendly name, else its id
    if (parts[0] === 'entity' && parts[1] === 'name' && parts.length === 2) {
      const entity = this.context.entity;
      if (!entity) return '';
      return entity.attributes?.friendly_name ?? entity.entity_id ?? '';
    }

    // Start with the full context
    let current = this.context;

    // Navigate through the path
    for (const part of parts) {
      if (current === null || current === undefined) {
        return null;
      }
      current = current[part];
    }

    // Explicitly handle null values - return empty string instead of null
    // This prevents "null" text from appearing in the UI
    if (current === null || current === undefined) {
      return '';
    }

    // Apply display_format for entity-related tokens (entity/hass/displayFormat were
    // already resolved above, ahead of the states.* special case).
    // Default is 'friendly' so {entity.state} shows HA-translated strings by default.
    // JS templates ([[[...]]] ) are unaffected — they always receive raw values.
    const entity = this.context.entity;

    if (isEntityState && entity && hass) {
      switch (displayFormat) {
        case 'raw':
          return current;
        case 'parts':
          return joinParts(haFormatStateParts(hass, entity));
        case 'unit':
          return extractUnit(haFormatStateParts(hass, entity));
        case 'friendly':
        default:
          return haFormatState(hass, entity);
      }
    }

    if (isEntityAttr && entity && hass) {
      const attrKey = parts[2];
      switch (displayFormat) {
        case 'raw':
          return current;
        case 'parts':
          return joinParts(haFormatAttrParts(hass, entity, attrKey));
        case 'unit':
          return extractUnit(haFormatAttrParts(hass, entity, attrKey));
        case 'friendly':
        default:
          return haFormatAttrValue(hass, entity, attrKey);
      }
    }

    return current;
  }

  /**
   * Public method to evaluate JavaScript templates only
   *
   * @param {string} content - Content with JavaScript templates
   * @returns {string} Content with templates evaluated
   */
  evaluateJavaScript(content) {
    if (!this._validateContent(content)) {
      return content;
    }
    return this._evaluateJavaScript(content);
  }

  /**
   * Public method to evaluate token templates only
   *
   * @param {string} content - Content with token templates
   * @returns {string} Content with tokens evaluated
   */
  evaluateTokens(content) {
    if (!this._validateContent(content)) {
      return content;
    }
    return this._evaluateTokens(content);
  }

  /**
   * Public method to evaluate Jinja2 templates only
   *
   * @param {string} content - Content with Jinja2 templates
   * @returns {Promise<string>} Content with Jinja2 evaluated
   */
  async evaluateJinja2(content) {
    if (!this._validateContent(content)) {
      return content;
    }
    return await this._haEvaluator.evaluate(content);
  }

  /**
   * Extract Jinja2 entity dependencies for tracking
   *
   * @param {string} content - Content to analyze
   * @returns {Array<string>} Array of entity IDs
   */
  extractDependencies(content) {
    return TemplateParser.extractJinja2Entities(content);
  }

  /**
   * Update the Home Assistant connection (also the one Jinja2 renders with)
   *
   * @param {Object} newHass - New hass object
   */
  updateHass(newHass) {
    this.context.hass = newHass;
    this._haEvaluator.getContext().hass = newHass;
  }

  /**
   * Get dependencies from template content
   *
   * @param {string} content - Template content to analyze
   * @returns {Array<string>} Array of dependency identifiers
   *
   * @example
   * evaluator.getDependencies('[[[return entity.state]]]')
   * // => ['entity']
   *
   * evaluator.getDependencies('{{entity.state}} {{variables.color}}')
   * // => ['entity', 'variables']
   */
  getDependencies(content) {
    if (!this._validateContent(content)) {
      return [];
    }

    const dependencies = new Set();

    // Extract from JavaScript templates
    const jsTemplates = TemplateParser.extractJavaScript(content);
    jsTemplates.forEach(template => {
      template.tokens.forEach(token => dependencies.add(token));
    });

    // Extract from token templates
    const tokens = TemplateParser.extractTokens(content);
    tokens.forEach(token => {
      if (token.parts.length > 0) {
        dependencies.add(token.parts[0]);
      }
    });

    return Array.from(dependencies);
  }

  /**
   * Update context (override to add validation)
   *
   * @param {Object} newContext - New context to merge
   */
  updateContext(newContext) {
    super.updateContext(newContext);
    // Jinja2 renders with the same context (hass, config, variables)
    this._haEvaluator.setContext(this.context);

    // Warn if critical context is missing
    if (!this.context.hass) {
      lcardsLog.warn('[LCARdSCardTemplateEvaluator] Context missing hass object');
    }
  }
}

// Expose for debugging
if (typeof window !== 'undefined') {
  window.__simpleCardTemplateEvaluator = LCARdSCardTemplateEvaluator;
}
