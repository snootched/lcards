---
paths:
  - "scripts/sync-*.js"
  - "scripts/data/**"
  - "src/assets/**"
  - "skills/**"
  - "scripts/build-user-skill.js"
  - "src/core/packs/**"
  - "THIRD_PARTY_LICENSES"
---

# Licensing and Attribution Rules

LCARdS credits everything it did not write, in every place it ships, before it ships (issue #433: UIX docs pages went out in the skill with only a hidden comment). Be overly compliant.

## The register

- `scripts/data/third-party-material.json` lists all non-npm third-party material: code ported or transcribed from another project, copied documentation, pictures, sounds, SVGs, data. npm packages are `scripts/data/third-party.json` (licences read from `node_modules`); fonts are `src/assets/fonts/fonts.json`.
- **Add the entry in the same change that brings the material in**: who made it, the copyright lines, the licence and its URL, the licence texts (`license_files`, verbatim, under `scripts/data/licenses/` or the snapshot folder), what LCARdS uses and changed, the file globs, and where it ships (`bundle`, `skill`, `docs`). Then `npm run build:licenses`.
- Only add material whose licence allows it. Unknown origin or no licence: ask the user before it goes in. Never guess an author or licence.
- LCARdS's own assets go in the register's `own.paths`.

## In the files

- A source file holding ported or transcribed code says so with `@third-party <id>` in its header, plus what was modified (Apache 2.0 asks for a notice on changed files). A file that only talks about material uses `@third-party-ok: <reason>`.
- Third-party SVGs carry an attribution comment inside the file; MSD pack metadata names `author`, `source`, `license`, `license_url`.
- Snapshot scripts (`sync-*`) copy the upstream licence files verbatim next to the snapshot.

## Where credits show

- Generated from the register: `THIRD_PARTY_LICENSES` (repo), `THIRD_PARTY_NOTICES.txt` (integration, `ships: bundle`), the skill's `THIRD_PARTY_NOTICES.md`, its per-page credit headers and plugin README Credits (`ships: skill`), and `<MaterialTable />` on `doc/credits.md`.
- By hand: thanks in `README.md` "Acknowledgements & thanks" and `doc/credits.md` "Acknowledgements" for anyone whose work LCARdS uses.
- CC BY material shows its credit where the reader sees it (not an HTML comment): creator, copyright, licence link, what changed.

## Checks

`tests/docs/third-party-material.test.js` (register shape, every asset and snapshot covered, the source lint, SVG credits, `THIRD_PARTY_LICENSES` current), `tests/docs/third-party.test.js` (npm and the bundle notices), `tests/docs/user-skill.test.js` (skill credits and licence files), `tests/docs/fonts-manifest.test.js`.
