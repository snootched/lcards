---
name: lcards-design-session
description: Run a design round for an LCARdS screen the maintainer will use every day - a console (weather, security, climate), a starter, a Studio or a config panel tab - from brief to built and reviewed. Pictures first, numbered choices with recommendations and costs, the maintainer's pick, then a build checked against the agreed pictures in the real Home Assistant, then review rounds. Use when the user asks to design or redesign a console or screen, for a UX overhaul, for a "design session" or "style session", for layout or look proposals to pick from, or to plan a new console starter. Not for a single option (lcards-card-option) or a docs page (lcards-docs-writer).
---

# LCARdS design session

The method the weather console's second round used (December 2026), which the maintainer asked to keep: "the proposals and the screens you generated this time are well more thought out and what is desired". The round before it built from the layout upward and left the agreed content out. So: think each screen through as something a person uses, draw it, let the maintainer choose from pictures, and only then build.

A round is several sessions. Keep everything for it in one folder, `reports/<topic>/` (local, gitignored): the brief, the design document, the build report and the pictures. Start each session from the folder's handoff note.

Design decisions are the maintainer's. Never settle a look or a behaviour question alone when a picture and a question would do; never ask them one at a time in chat either. Put them on the sheets.

## 1. The brief and the audit

1. Read the maintainer's request and any earlier review whole, in their words. Copy the points into the brief, numbered, so every later sheet and build step can cite them.
2. Read what was agreed before: earlier pictures, research, decisions. Ideas from research that never got built are the first thing to recover.
3. Look at the reference stills (`~/code/lcars-reference`, `reports/lcars-design-analysis.md`) and the design guidelines in the user skill (`skills/lcards/`) before drawing. The guidelines are loose; colours come only from theme variables and tokens.
4. Screenshot every screen as it is today, in each state, from the dev Home Assistant, at the room the real device gives it (the wall tablet: 1443 by 901 CSS px at 1.33, with the Home Assistant sidebar and header). Set states through console keys or the API; these are pictures, not tests.
5. Write down what the screen is for: who looks at it, at a glance and when working with it, what they tap, and what answers each tap. Interactions come before tracks and sizes.

## 2. The sheets and the questions

1. Draw what each screen becomes as HTML rendered to PNG (Playwright). One sheet per screen or state, at the device's size, on the real backdrop (a real picture of the map or card as built), in the real font, the theme's greys and two accents.
2. Draw states and interactions, not only the layout: what is selected, what a control shows, what a tap opens, what is there when nothing is selected, what an empty or failed state looks like.
3. Where there are real alternatives, draw them side by side, next to today's screenshot and next to the reference they come from.
4. Yellow numbered notes on a sheet say what a thing is and does. Choices are Q1 to Qn in the order of the sheets, printed on the sheet they belong to, each with a recommendation and its reason. Never number questions apart from the sheets.
5. The design document has one section per sheet (today's screenshot, the sheet, its questions beneath), a table from question to section, and a table of what each pick costs: exists, new and small, new and to be designed, needs a Home Assistant restart.
6. Check every fact on a sheet against the code or the data before showing it (counts, what exists, what is new). List what was not verified.
7. Say when a shape is our own invention and not from the references.
8. Build nothing until the pick. A later question gets the next free number and a picture of its own.

## 3. The build

1. Write the build order from the pick, card work first (new keys through `lcards-card-option`), then content, then movement, then devices.
2. Keep a gap table in the build report from the first step: in the picture, built, gap. Before a piece is called done, put a screenshot of the built screen beside its sheet and list every difference. What is left out goes in front of the maintainer as a list, never into a "left for later" note.
3. Check in the real Home Assistant by script (`scripts/lib/ha-browser.mjs`): real taps and drags where behaviour matters, screenshots that you then look at. A fix gets a test in the right layer.
4. Layouts adapt to their space (fr, minmax, clamp); nothing depends on one screen's px.
5. One heavy job at a time; single test files; commit when a piece settles and say what was and was not checked.
6. When working while the maintainer is away: decide what must not wait, record each decision in a "choices made without asking" table with the reason, and list new names for confirmation. Open the report with a "read this first" block: where it stands, what to look at in which order, what waits for an answer, what was not verified.

## 4. Review rounds

1. The maintainer reviews the built screen. Take their findings in their words into the report, numbered.
2. Report findings before fixing, unless told to work through them. A reported bug is reproduced first (by script, with a picture), then fixed, then tested.
3. Do a click-through walk of your own: every control, every state, leaving and returning, a refresh. List what you find.
4. A question that comes up gets a picture (built beside the sheet, or options A, B, C drawn) and a recommendation. If a reason you gave turns out wrong, say so.
5. Close each round with a report section: what was asked, what was built, pictures, checks, what is open, new names.
6. Park look questions for a style session when one is planned; list them, do not ask them one by one.

## 5. Closing a round

- The handoff note: where it stands, what waits for the maintainer, what was not verified, the kickoff line for the next session.
- Docs: each new key is documented when it is built; the screen's own page, its pictures, `npm run docs:build` and a reader test are a session of their own at the end.
- Release notes are one session when everything is in.

## Worked example

`reports/weather-console/w8/` on the maintainer's machine: `round-2.md` (the brief), `round-2-design.md` with `round2/` (the sheets, their source `index.html`, today's screenshots), `round-2-build.md` (the build report, review rounds and choice tables).
