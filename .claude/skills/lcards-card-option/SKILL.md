---
name: lcards-card-option
description: Add, change, rename or remove an LCARdS card/view/strategy config option (a YAML key) end to end - schema, runtime, editor, docs example, published schema, registries and tests together. Use when the user asks to add a new option or key to a card, make X configurable, expose X in the editor or in YAML, change what values an option accepts, rename or deprecate a key, support a new value (preset, type, position), or fix "the schema/editor/docs don't know key X".
---

# LCARdS card option change

The procedure lives in `doc/development/adding-a-card-option.md`. **Read it first, whole**: it owns the steps, the vocabulary table and the rename rules, and humans and forks follow it too. This skill is the checklist over its numbered steps plus what is specific to a Claude session. Read `.claude/rules/cards.md` before touching the card and `.claude/rules/editor.md` before touching the editor.

Never commit, stage or push unless the user asks. Never claim it works in Home Assistant; give test steps.

## Steps (numbers match the doc)

0. **Find every place the key lives.** Runtime reads, schema, editor and Studio dialogs, option lists, `CARD_PLUMBING_KEYS`, and on astrometrics `LIVE_TYPE_KEYS` / `WHOLE_NUMBER_KEYS`.
1. **Check the name on every card** against the doc's "The vocabulary" table and every schema, before writing code. **When two names compete** (the right name differs from what exists, or two cards already disagree), **stop and ask the user** which to standardise on; don't pick one yourself. A newly settled shared word goes into the doc's table and a check in `tests/docs/schema-vocabulary.test.js`. **Shapes count as much as names:** a value's form (a wrapper such as `{ map_range: { ... } }` against a bare `{ entity, ... }` object, a list against a map) is vocabulary too. Before building something another card already does in a different shape, list every existing shape with where it is released, recommend one, and ask; record the answer as a row of the vocabulary table. Never switch away from a shape the user has seen recommended (an audit, a plan) while implementing without asking again (2026-12-21: item 13 recommended the bare Astrometrics form, the build switched to `map_range` without asking, and a second pattern shipped).
2. **Schema.** Model exactly what the runtime accepts; a `description` on every property; `x-ui-hints` for the editor; no top-level `anyOf`/`oneOf` on an object. Does the runtime ignore the key under another setting? Then `scoped(when, ...)` (`x-ui-hints.when`), and check the neighbouring keys the change touches too.
3. **Runtime and editor.** The card's existing helpers; editor fields per `.claude/rules/editor.md` (`FormField`, commits through `_updateConfig`).
4. **Renames, removals and new values.** Unreleased: rename outright everywhere, no alias. Released: `deprecated` + `x-replacement`, migration if needed.
5. **Names that must exist.** Registry names, `registryIssues()` and a `config-validator.test.js` case for a new kind.
6. **Docs.** The table row, a block-style YAML example (`yaml live` when visible), a demo view when worth showing. For more than a row and an example (a new section, a page rework), hand the page to the `lcards-docs-writer` skill.
7. **Tests.** Node test or browser fixture for behaviour; the config that used to fail for a schema fix.
8. **Check.** The doc's list, one heavy command at a time (`npm run build` already runs typecheck). Single test files with the command in the doc.

## Report

- What changed in each place: schema, runtime, editor, docs, registries, tests.
- Any naming question you stopped on, and the user's answer.
- What couldn't be verified outside Home Assistant, with test steps for the user (editor fields always).
- The check results, and a commit message for the user to commit.
