# Upstream

- Source: https://github.com/BowTiedSwan/animejs-skills
- Commit: `cf2bed8` (2026-01-26)
- License: MIT (declared in the upstream README; the repo has no LICENSE file)
- Vendored: `SKILL.md` (from "Core Concepts" down), `references/api-reference.md`, `references/examples.md`. Not vendored: `README.md`, `install.sh`.
- The v3 to v4 callback/parameter rows in the LCARdS rules section are adapted from almeidamarcell/claude-code-skills `animejs` (Apache-2.0).
- `references/changes-5.0.md` is ours, not vendored: written 2026-12-09 for the 4.5.0 to 5.0.1 upgrade from the upstream release notes, the changelog and the LCARdS code.
- `references/changes-4.4-4.5.md` is ours, not vendored: written 2026-10-22 for the 4.3.6 to 4.5.0 upgrade from the upstream release notes and the 4.5.0 `.d.ts` (the vendored text stops at January 2026, before 4.4).

## Local patches (re-apply after a re-vendor)

Every patched line is marked: a trailing `<!-- lcards -->` in prose and tables, a trailing `// lcards` inside code blocks, and `<!-- lcards:begin -->` / `<!-- lcards:end -->` around whole sections that are ours. The frontmatter is always ours and is not marked. To re-vendor, diff the new upstream against commit `cf2bed8`, take the changes, then re-apply every marked line and section.

1. Frontmatter, title, install section replaced with the LCARdS description and "LCARdS rules" section.
2. String parametric eases (`'cubicBezier(..)'`, `'steps(..)'`) replaced with the generator functions; these strings were removed from core in anime.js 4.3.
3. `createSpring` replaced with `spring` (deprecated alias in 4.3).
4. Easing sitemap rewritten: v4 names (`in`/`out`/`inOut`/`outIn`) and generators as top-level exports, not on `eases`.
5. `anime.random` in named-import examples replaced with `utils.random`.
6. "React Integration" and "Bundle Sizes" in `SKILL.md` replaced with "Lit / Shadow DOM Integration"; "React Integration" in `references/examples.md` replaced with "Lit Integration" (2026-12-02).
7. (2026-10-22, upgrade to 4.5.0) Version lines; function-value examples take `(el, i, targets)` (4.4 changed the third argument from the count to the targets array); `revert()` described as restoring attributes and object props too.
8. (2026-12-02) Timeline positions corrected against 4.5.0 (`node_modules/animejs/dist/modules/timeline/position.js`): `'<'` is the end of the previous child and `'<<'` its start; `'>'` is not a position. The `api-reference.md` table and the examples that meant "start together" now use `'<<'`. `examples.md`: a NodeList spread before `.map`.
9. (2026-12-09, upgrade to 5.0.1) Version lines; `references/changes-5.0.md`; `window.lcards.anim.version` in the namespace list.

## Why this one

Compared 2026-10-21 against the installed animejs 4.3.6: freshtechbro/claudedesignskills is v3 syntax; INERATE/atelier is a 50-line stub; davidosemwegie/animejs-best-practices is WAAPI/React-first and imports names 4.3.6 does not export; almeidamarcell's teaches string spring/steps eases. Every candidate needed the 4.3 easing patch.

## Updating

When bumping `animejs` in `package.json`: run `tests/core/animejs-skill.test.js` (fails if the skill teaches a name the installed version no longer exports, or if the "Exact version" line names a different version than the one installed), then diff upstream for new content and re-apply the patches above, and add the release's changes to `references/changes-*.md`.
