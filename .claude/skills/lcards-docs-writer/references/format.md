# The formula: the agreed docs format and why

The format for user-facing docs pages, agreed with the user over four review rounds of the D2 pilot (2026-11-07: the slider card and astrometrics objects pages, each one long page split into an overview plus topic pages). `SKILL.md` has the working rules; this file keeps the formula in one committed place with the reasons behind it. `tests/docs/docs-format.test.js` enforces the mechanical parts on every page in its `FORMATTED` list.

Scope: user-facing docs (cards, core, getting started, configuration). The developer and architecture sections are deliberately complete and are not cut down this way.

## Every section

One object type, one config block or one feature per section, in this order:

1. **A bold first sentence** that says what it is and what you would use it for. One or two plain sentences after it may add context.
   - Why: users skim. The bold line alone has to tell them whether to read on.
2. **Zero to four bullets, only when needed,** each a full sentence that explains something: how it behaves, what to watch for, how keys work together. A bullet never lists keys ("Also: color and opacity") and is never a fragment. A fact about one key belongs in that key's table row.
   - Why: round 4 found keys introduced in bullets instead of tables, and fragment bullets. Readers then had two places to look and the tables were incomplete.
3. **A live example** (`yaml live`), so the reader gets the rendered card and the YAML. Every section with keys has one. Comments in the YAML label each part when the example shows more than one thing.
   - Why: readers copy examples verbatim, so they must be schema-clean and show what the section is about. Sections without an example (beam, glow in the pilot) were the hardest to follow.
4. **An optional `::: details More about <name>` block** for detail most readers can skip (edge cases, interactions with other features). Each item starts with a bold label. Disclose, don't cut.
   - Why: long-standing detail stays findable without slowing down the skim.
5. **The key table, last:** `| Key | Type | Default | Description |`, every key the section covers, in the order a reader needs them. Default is the real default from the code (`-` for none, `required`). Anything specific to one key goes in its row. Shared keys may be one row linking to the table that defines them (`[Line keys](#line-keys)`).
   - Why: one table shape everywhere is easy to scan and easy to check against the schema. The table after the example lets the reader see the result before the reference.

## YAML

**Written out in block style.** No `{ }` maps and no lists of maps on one line. Short lists of plain values stay inline (`[0, 0, 0]`, `[var(--a), var(--b)]`).

- Why: round 4 found one-line `{ }` YAML too condensed to read or edit, and users paste it into Home Assistant's editor as is.

## Wording

Short, plain sentences, no jargon the page has not explained, no em dashes, "Home Assistant" in full, Title Case for page titles and menu entries (round 2).

## Accuracy

Every table row, default, limit and key named in the text is checked against the schema and the code that reads it. Every example is schema-clean (`npm run build`), uses colours the docs site defines, does not clip, and is screenshotted and looked at.

- Why: prose and tables are not schema-checked, and that is where errors hid. The pilot fixed about 65 wrong defaults or keys (25 on the slider pages in round 2, about 40 more in round 4), most inherited from the old pages. Colours the docs site does not define (`var(--success-color)` at the time) rendered grey; text placed without a `zone` landed off the card. The live-cards Playwright checks (`tests/docs-site/live-cards.spec.js`) came out of those finds.
- Card bugs found while checking were reproduced, fixed and tested, not documented as workarounds.

## Pages

An overview of about 100 lines, topic pages as long as their sections need (the formula makes them longer; that is fine). Group topic pages by what a user is trying to do, not by schema nesting. Moved headings get `moved_anchors` frontmatter on released pages, and our own links are updated. Reader test (the `doc-coauthoring` skill, Stage 3) on each new overview.

- Why: the two pilot pages were over 800 lines each; nobody skims that. Old links keep working through `moved_anchors`.
