import { TemplateEvaluator } from './TemplateEvaluator.js';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { renderLive } from './live-templates.js';

/** One-shot renders since the page loaded (a template rendered once, not kept subscribed). */
let oneShotRenders = 0;

/**
 * One-shot render_template renders since the page loaded: templates no card or
 * rule keeps subscribed (alert overlay text, card-supplied names, `live: false`).
 * A number that climbs with every state change means a caller lost its owner.
 * @returns {number}
 */
export function oneShotRenderCount() {
  return oneShotRenders;
}

/**
 * HATemplateEvaluator - Server-side Jinja2 template evaluation via Home Assistant
 *
 * Uses Home Assistant's render_template WebSocket API to evaluate Jinja2 templates
 * server-side. This provides access to all HA template functions, filters, and state.
 *
 * @extends TemplateEvaluator
 *
 * @example
 * const evaluator = new HATemplateEvaluator({ hass, entity, config });
 * const result = await evaluator.evaluate('{{states("sensor.temp")}}°F');
 * // Result: "72°F"
 */
export class HATemplateEvaluator extends TemplateEvaluator {
  /**
   * Evaluate Jinja2 template using Home Assistant's render_template API
   *
   * @param {string} content - Content containing Jinja2 templates
   * @returns {Promise<string>} Content with Jinja2 templates evaluated
   *
   * @example
   * // Simple state access
   * await evaluate('{{states("sensor.temp")}}')  // "72"
   *
   * // With filters
   * await evaluate('{{states("sensor.temp") | float | round(1)}}')  // "72.0"
   *
   * // Time functions
   * await evaluate('{{now().strftime("%H:%M")}}')  // "14:30"
   *
   * // Conditional logic
   * await evaluate('{{states("light.living") == "on" ? "Active" : "Off"}}')
   */
  async evaluate(content) {
    if (!content || typeof content !== 'string') {
      return content;
    }

    // Quick exit if no Jinja2 templates (expressions {{...}}, control structures {%...%}, or comments {#...#})
    const hasExpressions = content.includes('{{') && content.includes('}}');
    const hasControlStructures = content.includes('{%') && content.includes('%}');
    const hasComments = content.includes('{#') && content.includes('#}');

    if (!hasExpressions && !hasControlStructures && !hasComments) {
      return content;
    }

    return /** @type {any} */ (this)._safeEvaluate(async () => {
      try {
        // Use Home Assistant's render_template API
        const result = await this._renderTemplate(content);
        this._logEvaluation(content, result, { type: 'jinja2', serverSide: true });
        return result;
      } catch (error) {
        lcardsLog.warn('[HATemplateEvaluator] Server-side evaluation failed:', error);
        this._logEvaluation(content, content, { type: 'jinja2', error: error.message });
        return content; // Return original on error
      }
    });
  }

  /**
   * Call Home Assistant's template rendering via WebSocket subscription
   *
   * A card's evaluator (context._liveTemplates, its template owner) keeps the
   * template subscribed (live-templates.js); otherwise a one-shot subscription
   * takes the first result and unsubscribes.
   *
   * @private
   * @param {string} template - Jinja2 template to render
   * @returns {Promise<string>} Rendered template result
   *
   * @throws {Error} If hass connection is unavailable or API call fails
   */
  async _renderTemplate(template) {
    const hass = this.context.hass || /** @type {any} */ (this).hass;
    if (!hass) {
      throw new Error('Home Assistant object not available');
    }

    if (!hass.connection) {
      // Connection not ready yet - wait a bit and retry
      lcardsLog.debug('[HATemplateEvaluator] Connection not ready, waiting for HA connection...');
      await new Promise(resolve => setTimeout(resolve, 100));

      if (!hass.connection) {
        throw new Error('Home Assistant connection not available after wait');
      }
    }

    const all = {
      // Card-supplied names (e.g. sky, point) as top-level variables
      ...(this.context.extra && typeof this.context.extra === 'object' ? this.context.extra : {}),
      config: this.context.config,
      user: this.context.hass?.user?.name,
      variables: this.context.variables
    };
    // Only the names the template uses: an open template is keyed by its variables,
    // and the card config changes (presets merged in, rule patches) where most
    // templates never read it
    /** @type {Record<string, any>} */
    const variables = {};
    for (const [name, value] of Object.entries(all)) {
      if (new RegExp(`\\b${name.replace(/[^\w]/g, '')}\\b`).test(template)) variables[name] = value;
    }

    // A card's templates stay subscribed (live-templates.js): Home Assistant sends
    // only changed results. Others (rules, one-off evaluations) render once.
    const owner = this.context._liveTemplates;
    if (owner) {
      return renderLive(hass.connection, template, variables, owner);
    }

    oneShotRenders++;
    return new Promise((resolve, reject) => {
      /** @type {(() => any) | undefined} */
      let unsubscribe;
      // Set once a result or the timeout ends this render. Home Assistant can send
      // the subscribe result and the first event in one websocket frame, so the
      // callback may run before subscribeMessage() resolves with the unsubscribe:
      // then .then() unsubscribes. Without this the subscription stayed open in
      // connection.commands and on the server for good (2026-11-17).
      let done = false;
      const end = () => {
        done = true;
        if (unsubscribe) {
          const unsub = unsubscribe;
          unsubscribe = undefined;
          Promise.resolve().then(unsub).catch(() => {});
        }
      };
      const timeout = setTimeout(() => {
        end();
        reject(new Error('Template rendering timed out after 5 seconds'));
      }, 5000);

      // Subscribe to render_template - it will immediately return result.
      // `variables` mirrors the context already available to [[[JS]]] and {token}
      // templates (see LCARdSCard.processTemplate()), so {{ config.x }} / {{ user }} /
      // {{ variables.x }} work the same way inside Jinja2 templates too.
      hass.connection.subscribeMessage(
        (result) => {
          if (done) return;
          clearTimeout(timeout);
          end();

          lcardsLog.trace('[HATemplateEvaluator] Received result:', result);

          // Result is an object with a 'result' property containing the rendered string
          const rendered = result?.result !== undefined ? String(result.result) : String(result || '');
          resolve(rendered);
        },
        {
          type: 'render_template',
          template: template,
          variables
        }
      ).then((unsub) => {
        if (done) Promise.resolve().then(unsub).catch(() => {});
        else unsubscribe = unsub;
      }).catch((error) => {
        clearTimeout(timeout);
        reject(error);
      });
    });
  }

  /**
   * Batch evaluate multiple Jinja2 templates efficiently
   *
   * Useful when a card has multiple fields with Jinja2 templates.
   * Currently evaluates sequentially but could be optimized for parallel execution.
   *
   * @param {Object.<string, string>} templates - Map of field names to template strings
   * @returns {Promise<Object.<string, string>>} Map of field names to evaluated results
   *
   * @example
   * const results = await evaluateBatch({
   *   label: '{{states("sensor.temp")}}°F',
   *   secondary: '{{now().strftime("%H:%M")}}'
   * });
   * // { label: "72°F", secondary: "14:30" }
   */
  async evaluateBatch(templates) {
    const results = /** @type {{[x:string]: any}} */ ({});

    for (const [key, template] of Object.entries(templates)) {
      results[key] = await this.evaluate(template);
    }

    return results;
  }

  /**
   * Test if a template can be evaluated (checks for HA connection)
   *
   * @returns {boolean} True if HA connection is available
   */
  canEvaluate() {
    return !!(this.context.hass && this.context.hass.connection);
  }
}
