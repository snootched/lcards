import { linearMap } from '../../utils/linearMap.js';
import { TemplateDetector } from '../templates/TemplateDetector.js';
import { TemplateParser } from '../templates/TemplateParser.js';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { compareNumericBounds } from '../../utils/comparison-utils.js';
import { resolveTarget } from '../../utils/ha-targets.js';
import { readAttribute } from '../../utils/entity-attribute.js';

export function compileRule(rule, issues) {
  const raw = rule.when;
  const compiled = {
    tree: raw ? compileNode(raw, issues, rule.id) : alwaysTrueNode(),
    deps: {
      entities: new Set(),
      // time_between / weekday_in / random_chance: the result changes with the clock
      // (or on each check), so the engine re-checks the rule every minute
      time: false
    }
  };
  collectDeps(compiled.tree, compiled.deps);
  return compiled;
}

function compileNode(node, issues, ruleId) {
  if (!node) return alwaysTrueNode();
  if (Array.isArray(node)) {
    return { type: 'all', nodes: node.map(n => compileNode(n, issues, ruleId)) };
  }
  if (node.all) {
    return { type: 'all', nodes: node.all.map(n => compileNode(n, issues, ruleId)) };
  }
  if (node.any) {
    return { type: 'any', nodes: node.any.map(n => compileNode(n, issues, ruleId)) };
  }
  if (node.not) {
    return { type: 'not', node: compileNode(node.not, issues, ruleId) };
  }

  // ✨ NEW: Auto-detect template type from 'condition' field
  if (node.condition) {
    // Trimmed: a YAML block scalar (`condition: |`) keeps a trailing newline.
    const conditionStr = String(node.condition).trim();

    // Debug: Log condition string to help diagnose YAML escaping issues
    if (conditionStr.includes('[[[') || conditionStr.includes('{{')) {
      lcardsLog.trace('[compileConditions] Condition string:', conditionStr);
      lcardsLog.trace('[compileConditions] String length:', conditionStr.length);
      lcardsLog.trace('[compileConditions] Has backslashes:', conditionStr.includes('\\'));
    }

    // JavaScript with [[[ ]]] syntax (like custom-button-card)
    if (conditionStr.includes('[[[') && conditionStr.includes(']]]')) {
      const code = conditionStr.slice(3, -3).trim();
      lcardsLog.trace('[compileConditions] Detected JavaScript with [[[]]]. Code:', code);

      // Don't add extra 'return' - user's code should handle it
      return {
        type: 'javascript',
        code: code,
        detected: true
      };
    }

    // Jinja2 (double braces)
    if (conditionStr.includes('{{') && conditionStr.includes('}}')) {
      lcardsLog.trace('[compileConditions] Detected Jinja2 template');
      return {
        type: 'jinja2',
        template: conditionStr,
        detected: true
      };
    }

    // If no special syntax, log a warning
    lcardsLog.warn('[compileConditions] ⚠️ Plain string condition not supported. Use [[[ ]]] for JavaScript or {{ }} for Jinja2');
    issues.push({
      ruleId,
      severity: 'error',
      message: `Plain string conditions not supported. Use [[[ ]]] for JavaScript or {{ }} for Jinja2: "${conditionStr}"`
    });
    // Never matches (like an unknown condition key); it used to compile to
    // 'always', so a mistyped condition made the rule apply everywhere.
    return { type: 'invalid', reason: 'plain-string', raw: conditionStr };
  }

  // ✨ NEW: Explicit type support (for power users)
  if (node.jinja2) {
    return {
      type: 'jinja2',
      template: node.jinja2,
      detected: false  // Explicitly declared
    };
  }

  if (node.javascript || node.js) {
    return {
      type: 'javascript',
      code: node.javascript || node.js,
      detected: false
    };
  }

  if (node.map_range_cond) {
    const c = { ...node.map_range_cond };
    return { type: 'map_range_cond', c };
  }
  // Entities picked in Home Assistant's terms (labels, areas, devices, floors,
  // entities), each compared like an entity condition; match: any (default) or all.
  // The entities are resolved when the rule is evaluated, so a label change applies.
  if (node.target && typeof node.target === 'object' && !Array.isArray(node.target)) {
    const c = { ...node };
    delete c.target;
    delete c.match;
    if (c.state !== undefined && c.equals === undefined) {
      c.equals = c.state;
      delete c.state;
    }
    return { type: 'target', target: node.target, match: node.match === 'all' ? 'all' : 'any', c };
  }
  if (node.entity || node.entity_attr) {
    // ✨ FIXED: Normalize 'state' property to 'equals' for comparison
    const c = { ...node };
    if (c.state !== undefined && c.equals === undefined) {
      c.equals = c.state;
      delete c.state;
    }
    // Attribute conditions come in two forms: `entity_attr: light.x` (documented)
    // and `entity: light.x` + `attribute:` (written by the condition editor).
    // Both compare `attributes[attribute]` of the entity.
    if (node.entity_attr != null || node.attribute != null) {
      if (!c.entity && typeof node.entity_attr === 'string') c.entity = node.entity_attr;
      return { type: 'entity_attr', c };
    }
    return { type: 'entity', c };
  }
  if (node.time_between) {
    return { type: 'time_between', range: node.time_between };
  }
  if (node.weekday_in) {
    return { type: 'weekday_in', list: node.weekday_in };
  }
  if (node.sun_elevation) {
    return { type: 'sun_elevation', cmp: node.sun_elevation };
  }
  if (node.random_chance != null) {
    return { type: 'random_chance', p: node.random_chance };
  }
  // Fallback treat as entity-like invalid condition → always false
  return { type: 'invalid', reason: 'unrecognized', raw: node };
}

function collectDeps(node, deps) {
  switch (node.type) {
    case 'all':
    case 'any':
      node.nodes.forEach(n => collectDeps(n, deps));
      break;
    case 'not':
      collectDeps(node.node, deps);
      break;
    case 'entity':
    case 'entity_attr':
    case 'map_range_cond':
      if (node.c?.entity) deps.entities.add(node.c.entity);
      break;
    case 'time_between':
    case 'weekday_in':
    case 'random_chance':
      deps.time = true;
      break;
    case 'sun_elevation':
      deps.entities.add('sun.sun');
      break;
    case 'target': {
      // entities named directly; the rest depend on the registries and are added by
      // the engine (targetsOf + resolveTarget against its current hass)
      const named = node.target.entity_id;
      for (const id of Array.isArray(named) ? named : named ? [named] : []) deps.entities.add(id);
      break;
    }
    // ✨ NEW: Extract dependencies from template conditions
    case 'jinja2':
      // Extract entity IDs from Jinja2 templates
      try {
        const jinja2Entities = TemplateParser.extractJinja2Entities(node.template);
        jinja2Entities.forEach(entityId => deps.entities.add(entityId));
      } catch (error) {
        // Parsing failed, no dependencies extracted
      }
      break;
    case 'javascript':
      // Entities read as states['domain.object'] (or hass.states[...]): without
      // these deps the rule never re-evaluated when the entity changed.
      for (const match of String(node.code).matchAll(/states\s*\[\s*['"`]([a-z_]+\.[\w-]+)['"`]\s*\]/g)) {
        deps.entities.add(match[1]);
      }
      break;
  }
}

/**
 * The Home Assistant target objects of a compiled tree's `target` conditions.
 * @param {any} node
 * @param {any[]} [out]
 * @returns {any[]}
 */
export function targetsOf(node, out = []) {
  if (!node) return out;
  if (node.type === 'target') out.push(node.target);
  else if (node.type === 'not') targetsOf(node.node, out);
  else if (Array.isArray(node.nodes)) node.nodes.forEach(n => targetsOf(n, out));
  return out;
}

function alwaysTrueNode() {
  return { type: 'always' };
}

/**
 * Evaluate Jinja2 template condition via Home Assistant
 *
 * @param {Object} tree - Compiled Jinja2 node
 * @param {Object} ctx - Evaluation context
 * @param {Object} ctx.unifiedTemplateEvaluator - UnifiedTemplateEvaluator instance
 * @returns {Promise<boolean>} True if condition matches
 */
async function evalJinja2(tree, ctx) {
  if (!ctx.unifiedTemplateEvaluator) {
    lcardsLog.warn('[compileConditions] ⚠️ UnifiedTemplateEvaluator not available for Jinja2 evaluation');
    return false;
  }

  try {
    // Evaluate Jinja2 template - result is a string
    const result = await ctx.unifiedTemplateEvaluator.evaluateAsync(tree.template);

    // A template that failed to render (no connection, a template error) comes back
    // as its own text, which the truthy fallback below took as a match
    if (result === tree.template) {
      lcardsLog.warn('[evalJinja2] Template did not render; the condition is false:', tree.template);
      return false;
    }

    lcardsLog.trace('[evalJinja2] Template:', tree.template);
    lcardsLog.trace('[evalJinja2] Raw result:', result, 'Type:', typeof result);

    // Handle direct boolean/number results
    if (typeof result === 'boolean') {
      lcardsLog.trace('[evalJinja2] Direct boolean result:', result);
      return result;
    }

    if (typeof result === 'number') {
      lcardsLog.trace('[evalJinja2] Numeric result, converting:', result !== 0);
      return result !== 0;
    }

    // Convert result to boolean
    // Jinja2 may return: "True", "False", "true", "false", "1", "0", "yes", "no"
    const resultStr = String(result).trim().toLowerCase();
    lcardsLog.trace('[evalJinja2] String result after normalization:', resultStr);

    const truthyValues = ['true', '1', 'yes', 'on'];
    const falsyValues = ['false', '0', 'no', 'off', '', 'none'];

    if (truthyValues.includes(resultStr)) {
      lcardsLog.trace('[evalJinja2] Matched truthy value, returning true');
      return true;
    }

    if (falsyValues.includes(resultStr)) {
      lcardsLog.trace('[evalJinja2] Matched falsy value, returning false');
      return false;
    }

    // Try numeric conversion as fallback
    const numValue = parseFloat(resultStr);
    if (!isNaN(numValue)) {
      lcardsLog.trace('[evalJinja2] Numeric conversion:', numValue, 'Returning:', numValue !== 0);
      return numValue !== 0;
    }

    // If result is non-empty string, treat as truthy
    lcardsLog.trace('[evalJinja2] Non-empty string, treating as truthy:', resultStr.length > 0);
    return resultStr.length > 0;

  } catch (error) {
    lcardsLog.error('[compileConditions] ❌ Jinja2 evaluation failed:', error);
    lcardsLog.error('Template:', tree.template);
    return false;
  }
}

/**
 * Evaluate JavaScript condition
 * Simple approach like custom-button-card: just pass hass and states
 *
 * @param {Object} tree - Compiled JavaScript node
 * @param {Object} ctx - Evaluation context with hass, entity, etc
 * @returns {boolean} True if condition matches
 */
function evalJavaScript(tree, ctx) {
  const code = tree.code;

  try {
    // Create function with available context
    // Same approach as custom-button-card
    const func = new Function(
      'entity',
      'hass',
      'states',
      code
    );

    // Execute with context values
    const result = func(
      ctx.entity,
      ctx.hass,
      ctx.hass?.states || {}
    );

    // Ensure boolean result
    return !!result;

  } catch (error) {
    lcardsLog.error('[compileConditions] ❌ JavaScript evaluation failed:', error);
    lcardsLog.error('[compileConditions] Error message:', error.message);
    lcardsLog.error('[compileConditions] Error stack:', error.stack);
    lcardsLog.error('[compileConditions] Code:', code);
    lcardsLog.error('[compileConditions] Context keys:', Object.keys(ctx));
    return false;
  }
}

export async function evalCompiled(tree, ctx) {
  switch (tree.type) {
    case 'always':
      return true;

    case 'all':
      // Evaluate all conditions (in parallel for performance)
      const allResults = await Promise.all(
        tree.nodes.map(n => evalCompiled(n, ctx))
      );
      return allResults.every(r => r);

    case 'any':
      // Evaluate all conditions (in parallel)
      const anyResults = await Promise.all(
        tree.nodes.map(n => evalCompiled(n, ctx))
      );
      return anyResults.some(r => r);

    case 'not':
      const notResult = await evalCompiled(tree.node, ctx);
      return !notResult;

    // ✨ NEW: Async template conditions
    case 'jinja2':
      return await evalJinja2(tree, ctx);

    case 'javascript':
      return evalJavaScript(tree, ctx);  // Sync

    // Existing conditions (sync)
    case 'entity':
      return evalEntity(tree.c, ctx);
    case 'entity_attr':
      return evalEntityAttr(tree.c, ctx);
    case 'map_range_cond':
      return evalMapRangeCond(tree.c, ctx);
    case 'target':
      return evalTarget(tree, ctx);
    case 'time_between':
      return evalTimeBetween(tree.range, ctx);
    case 'weekday_in':
      return evalWeekdayIn(tree.list, ctx);
    case 'sun_elevation':
      return evalSunElevation(tree.cmp, ctx);
    case 'random_chance':
      return Math.random() < (tree.p || 0);

    default:
      return false;
  }
}

function getEntity(c, ctx) {
  if (!c.entity) return null;
  return ctx.getEntity?.(c.entity) || null;
}

function evalEntity(c, ctx) {
  const ent = getEntity(c, ctx);
  if (!ent) return false;
  const valRaw = ent.state;
  return compareValue(valRaw, c);
}

function evalEntityAttr(c, ctx) {
  const ent = getEntity(c, ctx);
  if (!ent) return false;
  const attrName = c.attribute;
  if (!attrName) return false;
  const valRaw = readAttribute(ent, attrName);
  return compareValue(valRaw, c);
}

/**
 * A `target` condition: every entity the target resolves to is compared like an
 * entity condition (its state, or `attribute`). `match: any` needs one, `all` every
 * one; a target that resolves to no entity is false either way.
 */
function evalTarget(node, ctx) {
  const ids = resolveTarget(ctx.hass, node.target);
  if (!ids.length) return false;
  const c = node.c;
  const test = (id) => {
    const ent = ctx.getEntity?.(id) || ctx.hass?.states?.[id];
    if (!ent) return false;
    const value = c.attribute != null ? readAttribute(ent, c.attribute) : ent.state;
    return compareValue(value, c);
  };
  return node.match === 'all' ? ids.every(test) : ids.some(test);
}

function evalMapRangeCond(c, ctx) {
  const ent = getEntity(c, ctx);
  if (!ent) return false;
  // `attribute` reads that attribute, as map_range does everywhere else (ignored until 2026-12-19)
  const val = Number(c.attribute != null ? readAttribute(ent, c.attribute) : ent.state);
  if (!Number.isFinite(val)) return false;
  const [inA, inB] = c.input || [];
  const [outA, outB] = c.output || [];
  if (![inA,inB,outA,outB].every(Number.isFinite)) return false;
  // clamp is on unless set false, as for map_range everywhere else
  const mapped = linearMap(val, inA, inB, outA, outB, c.clamp !== false);
  return compareValue(mapped, c);
}

function compareValue(valRaw, c) {
  const num = Number(valRaw);
  const isNum = Number.isFinite(num);
  if (c.equals != null) return valRaw == c.equals;
  if (c.not_equals != null) return valRaw != c.not_equals;
  if (c.in) return Array.isArray(c.in) && c.in.includes(valRaw);
  if (c.not_in) return Array.isArray(c.not_in) && !c.not_in.includes(valRaw);
  if (c.regex) {
    try {
      const re = new RegExp(c.regex);
      return re.test(String(valRaw));
    } catch {
      return false;
    }
  }
  const hasBound = c.above != null || c.at_least != null || c.below != null || c.at_most != null;
  if (hasBound) return isNum && compareNumericBounds(num, c);
  // If only equals-like handled earlier; default false unless no operator (treated as truthy existence)
  return c.equals == null && c.not_equals == null && c.in == null && c.not_in == null && c.regex == null ? !!valRaw : false;
}

function evalTimeBetween(range, ctx) {
  if (typeof range !== 'string') return false;
  const m = range.match(/^(\d\d):(\d\d)-(\d\d):(\d\d)$/);
  if (!m) return false;
  const now = ctx.now ? new Date(ctx.now) : new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const start = Number(m[1]) * 60 + Number(m[2]);
  const end = Number(m[3]) * 60 + Number(m[4]);
  if (start <= end) return mins >= start && mins <= end;
  // wrap past midnight
  return mins >= start || mins <= end;
}

function evalWeekdayIn(list, ctx) {
  if (!Array.isArray(list) || !list.length) return false;
  const wd = (ctx.now ? new Date(ctx.now) : new Date()).getDay(); // 0=Sun
  const map = ['sun','mon','tue','wed','thu','fri','sat'];
  return list.map(s => s.toLowerCase()).includes(map[wd]);
}

function evalSunElevation(cmp, ctx) {
  const elev = ctx.sun?.elevation;
  if (!Number.isFinite(elev)) return false;
  return compareNumericBounds(elev, cmp);
}
