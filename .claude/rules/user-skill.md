---
paths:
  - "skills/lcards/**"
  - "scripts/build-user-skill.js"
  - "scripts/eval-skill.js"
---

# User Skill and Plugin Rules

`skills/lcards/` is the source of the skill LCARdS users install (not a project skill): Claude writes their LCARdS YAML with it. It ships as `lcards-skill.zip` (claude.ai) and as a Claude Code plugin with a hook and commands.

- **Source vs generated.** Edit only `skills/lcards/` (`SKILL.md`, `references/*.md`, `scripts/`, `plugin/` with `commands/`, `hooks/`, `evals/`). `scripts/build-user-skill.js` (`npm run build:skill`, inside `docs:build`) adds the generated references: schemas, registries, the user docs as markdown, the gallery, HA-LCARS and UIX. `plugins/lcards/` is written by `npm run plugin:tree` in the release steps: never edit it by hand.
- **Snapshots** under `scripts/data/` (HA-LCARS, UIX) change only through `npm run sync:ha-lcars` / `sync:uix`; never hand-edit them.
- **Docs are the content.** The skill ships the user docs; fix a fact in `doc/` and keep `SKILL.md`'s instructions in step with it. `tests/docs/user-skill.test.js` checks every path `SKILL.md` names exists in the package, the description length, the hook and commands.
- **Claude only.** Build and test for Claude (Claude Code and claude.ai); no workarounds for other assistants. On claude.ai only the skill arrives (no hook, no commands), and the checker needs code execution.
- **Writing:** imperative instructions to Claude, concrete and checkable; "Home Assistant" in full; no em dashes; colours only as theme roles (`theme:` tokens, `var(--lcars-*)`), never hex.
- **Check a change** with `npm run build:skill` and `npm test`; for behaviour, `npm run eval:skill` (the cases in `plugin/evals/`). Plugin layout: `claude plugin validate plugins/lcards` after `plugin:tree`.
- A plugin update reaches users only with a new version (the build stamps `package.json`'s).
