---
paths:
  - "src/cards/schemas/**"
  - "scripts/lib/card-schemas.js"
  - "scripts/lib/config-validator.js"
  - "scripts/lib/registries.js"
  - "scripts/lib/schema-publish.js"
  - "scripts/*schema*"
  - "scripts/validate-doc-examples.js"
  - "scripts/build-validator.js"
---

# LCARdS Schemas and Config Checker Rules

Adding or changing a config key follows the `lcards-card-option` project skill (schema, runtime, editor, docs, registries, tests together). This file is how the schema pipeline fits together.

- `scripts/lib/card-schemas.js` is the one list of schemas (every card including MSD, the layout view, the shell strategy) used by the doc validator, the description check and `generate-llm-schema.js`. It is built with the same option lists the cards pass at runtime (`TEXT_POSITIONS` in `src/cards/schemas/schema-options.js`, built-in presets and components); `tests/docs/schema-registry.test.js` fails if a registered card has no entry or the lists drift.
- A new card also calls its `static registerSchema()` from the list in `src/lcards-main.js` (it registers with `window.lcards.core.configManager.registerCardSchema()`); without it runtime validation never sees the schema.
- Every property has a `description` (`scripts/check-schema-descriptions.js` in `npm run build`; the backlog is `scripts/schema-description-baseline.txt`). No em dashes, "Home Assistant" in full.
- Shared card-level keys live in `cardLevelProperties` (`src/cards/schemas/common-schemas.js`). When a doc example needs a key the schema doesn't declare, add it there or to the card's schema; never mark the block `no-validate`.
- Keep names consistent across cards (`tests/docs/schema-vocabulary.test.js` guards the entity mapping words and astrometrics nesting); the vocabulary table is in `doc/development/adding-a-card-option.md`.
- No top-level `anyOf`/`oneOf` on an object schema: CoreValidationService then checks only the branches and skips `properties`. Put "one of these keys is required" in `config-validator.js` instead.
- A key the runtime ignores under another setting carries `x-ui-hints.when` (`scoped(when, schema)`, `src/cards/schemas/scoped.js`); editors hide it then. `tests/editor/schema-when-guard.test.js` checks every `when` names a real key and value. `x-ui-hints` never reaches the published schemas or the skill's checker (`stripSchema()`, `scripts/build-validator.js`).
- Template strings (`{{ }}`, `[[[ ]]]`) bypass `pattern` both in ajv and CoreValidationService; never add a pattern that rejects them.

## Publishing

- `generate-llm-schema.js` (packing in `scripts/lib/schema-publish.js`) writes the full bundle plus per-card files under `schema/`, big subsystems in `schema/shared/`. `tests/docs/schema-publish.test.js` proves the packing lossless, compiles every file in ajv and holds the size budgets (card files under 116 KB; raised as needed with a dated reason in the test, no approval needed: the maintainer, 2026-12-26).
- The published files (`doc/public/lcards-schema.json`, `doc/public/schema/`) are generated and gitignored: fix the source.

## Config checker

- One checker, `scripts/lib/config-validator.js`, serves the doc examples (`npm run build`, strict: schema errors and unknown keys fail) and the user CLI (`npm run validate:config -- <file>`, bundled standalone by `scripts/build-validator.js`): schema, unknown keys, and names that must exist.
- Names come from `scripts/lib/registries.js` (built-in presets, components and their presets, animation and background presets, filters, sound assets, MSD backgrounds, built-in models, theme tokens; published as `schema/registries.json`). A new kind of built-in name the config can reference gets a list in `buildRegistries()` and a check in `registryIssues()` (warnings: packs can add names), plus a case in `tests/docs/config-validator.test.js`.
- `tests/core/presets-doc.test.js` keeps the `doc/core/presets.md` tables in sync with the packs.
- Scripts that run the checker use `node --no-maglev` (ajv's generated validators make V8's Maglev compiler use about 10 GB).
