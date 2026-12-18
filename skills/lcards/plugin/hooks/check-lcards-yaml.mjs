#!/usr/bin/env node
/**
 * LCARdS plugin hook (PostToolUse on Write/Edit/MultiEdit): when Claude writes a YAML
 * file that holds LCARdS config, run the bundled config checker on it and hand the
 * result back. Errors block (Claude must fix them); warnings, and a clean pass, come back as context.
 * Any other file is a silent no-op. A checker that crashes or times out on LCARdS YAML
 * says so (context, not a block), so Claude doesn't take silence for a pass.
 */
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.env.CLAUDE_PLUGIN_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '..');
const checker = join(root, 'skills/lcards/scripts/lcards-validate.mjs');

let input;
try { input = JSON.parse(readFileSync(0, 'utf8')); } catch { process.exit(0); }
const file = input?.tool_input?.file_path;
if (typeof file !== 'string' || !/\.ya?ml$/i.test(file) || !existsSync(file) || !existsSync(checker)) process.exit(0);
let text;
try { text = readFileSync(file, 'utf8'); } catch { process.exit(0); }
if (!/custom:(lcards-|lcars-shell)/.test(text)) process.exit(0);

const run = spawnSync(process.execPath, [checker, '--json', file], { encoding: 'utf8', timeout: 30000 });
/** The checker didn't produce a result: tell Claude instead of passing silently. */
const notRun = (why) => {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse',
    additionalContext: `The LCARdS config checker did not run on ${file} (${why}). Don't treat that as a pass: run /lcards:check on the file, or check the keys against the skill's references/schema/.` } }));
  process.exit(0);
};
if (run.error) notRun(run.error.code === 'ETIMEDOUT' ? 'timed out after 30 s' : run.error.message);
let issues;
// a non-zero exit with JSON is the normal "errors found" result; no JSON at all means it failed
try { issues = JSON.parse(run.stdout); } catch { notRun(`exit ${run.status}${run.stderr ? `: ${run.stderr.trim().split('\n').pop()}` : ''}`); }
if (!Array.isArray(issues) || !issues.length) {
  // Say so: after a fix, silence would leave Claude unsure the file was rechecked
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse',
    additionalContext: `LCARdS config checker on ${file}: passed (no errors, no warnings).` } }));
  process.exit(0);
}

const line = (i) => `- ${i.severity} ${i.path || '(root)'} [${i.tag}]: ${i.message}`;
const errors = issues.filter(i => i.severity === 'error');
const warnings = issues.filter(i => i.severity === 'warning');
const notes = issues.filter(i => i.severity !== 'error' && i.severity !== 'warning');
const report = `LCARdS config checker on ${file}:\n${[...errors, ...warnings, ...notes].map(line).join('\n')}`;
const noteHint = notes.length ? ' Each info note is advice, not a fault: tell the user in a sentence, and change the YAML for it only if they agree (a token shows a state differently from Jinja2).' : '';
const out = errors.length
  ? { decision: 'block', reason: `${report}\nFix every error (and the warnings, usually typos) before handing the YAML over.${noteHint}` }
  : { hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: `${report}\nNo errors.${warnings.length ? ' Check each warning: an unknown name is almost always a typo.' : ''}${noteHint}` } };
process.stdout.write(JSON.stringify(out));
