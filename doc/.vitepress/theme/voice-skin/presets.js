// Snapshot of lcards-ks-voice-skin/preview/presets.js at 956e9a9.
// Do not edit: change the plugin, then run npm run sync:voice-skin.
// @third-party lcards-voice-skin: from lcards-ks-voice-skin by Jason Weyermars (Apache-2.0); LICENSE and NOTICE beside this file.
// Presets: a named frame with a module per slot, the starting point a user picks on the kiosk.
// Every slot can still be changed in the plugin's settings; a preset only sets the defaults.
export const PRESETS = {
  // ---- full, Picard
  'comm-wave': { name: 'Comm wave', frame: 'deck', slots: { wave: 'comb', state: 'pair', command: 'line', answer: 'fade', tools: 'rows' } },
  crystal: { name: 'Crystal lattice', frame: 'deck', slots: { wave: 'spectrum', state: 'header', command: 'pair', answer: 'fade', tools: 'rows' } },
  briefing: { name: 'Briefing', frame: 'bracket', slots: { level: 'ladder', state: 'blocks', command: 'bar', answer: 'fade', tools: 'steps' } },
  helix: { name: 'Helix', frame: 'bracket', slots: { level: 'helix', state: 'header', command: 'line', answer: 'pages', tools: 'steps' } },
  // ---- full, classic
  'vital-scan': { name: 'Vital scan', frame: 'scan', slots: { band: 'band', state: 'blocks', scope: 'comb', command: 'line', answer: 'fade' } },
  'matrix-scan': { name: 'Matrix scan', frame: 'scan', slots: { band: 'band', state: 'blocks', scope: 'matrix', command: 'pair', answer: 'fade' } },
  console: { name: 'Console', frame: 'frame', slots: { state: 'blocks', level: 'meter', command: 'line', answer: 'fade' } },
  // ---- docked
  'header-bar': { name: 'Header bar', frame: 'header', slots: { state: 'header', level: 'meter', answer: 'fade' } },
  'bracket-bar': { name: 'Bracket bar', frame: 'bracketbar', slots: { level: 'ladder', state: 'header', answer: 'fade' } },
  'pill-bar': { name: 'Pill bar', frame: 'pillbar', slots: { state: 'pill', answer: 'ticker', level: 'ladder' } },
  strip: { name: 'Strip', frame: 'strip', slots: { state: 'pair', answer: 'fade', level: 'block' } },
};
