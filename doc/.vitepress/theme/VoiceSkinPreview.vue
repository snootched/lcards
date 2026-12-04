<script setup>
/**
 * VoiceSkinPreview: the LCARdS Voice Skin for Kiosk Satellite, drawn live with the
 * plugin's own preview kit (voice-skin/, a snapshot from npm run sync:voice-skin).
 * The controls are the plugin's settings with the names Kiosk Satellite shows, and
 * they resolve as the plugin's SkinConfig does: a preset per look, then an override
 * per part ("From preset"), then the colour settings over the dashboard's colours.
 */
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue';
import { palette, applyColours, COLOURS } from './voice-skin/kit.js';
import { LEVEL, STATE, ANSWER, COMMAND, TOOLS } from './voice-skin/modules.js';
import { FRAMES } from './voice-skin/frames.js';
import { PRESETS } from './voice-skin/presets.js';

const REG = { LEVEL, STATE, ANSWER, COMMAND, TOOLS };

/** Module key -> the title Kiosk Satellite lists (Modules.java). */
const TITLES = {
  LEVEL: { comb: 'Comb', spectrum: 'Spectrum', matrix: 'Matrix scan', helix: 'Helix', meter: 'Segmented meter', ladder: 'Ladder', band: 'Marker band', block: 'Fill block' },
  STATE: { pair: 'Word pair', blocks: 'Phase blocks', header: 'Square and word', pill: 'Pill' },
  ANSWER: { fade: 'Fade', pages: 'Pages', ticker: 'Ticker' },
  COMMAND: { bar: 'Light bar', line: 'Line', pair: 'Label and command' },
  TOOLS: { rows: 'Readout rows', steps: 'Step counter', dots: 'Dot row' },
};
/** The frame slot each frame's "Voice level" setting drives (Frames.java mainLevel). */
const MAIN_LEVEL = { deck: 'wave', scan: 'band' };
/** Part settings per look: setting, title, module kind (SkinConfig FULL_SLOTS / DOCKED_SLOTS). */
const PARTS = {
  full: [['level', 'Voice level', 'LEVEL'], ['scope', 'Scope', 'LEVEL'], ['state', 'State', 'STATE'], ['command', 'Command', 'COMMAND'], ['answer', 'Answer', 'ANSWER'], ['tools', 'Tools', 'TOOLS']],
  docked: [['level', 'Voice level', 'LEVEL'], ['state', 'State', 'STATE'], ['answer', 'Answer', 'ANSWER']],
};
const HIDEABLE = ['scope', 'tools'];
const SCREENS = { '1005x600': 'Tablet landscape (1005 × 600 dp)', '600x1005': 'Tablet portrait (600 × 1005 dp)', '1280x800': '10 inch tablet (1280 × 800 dp)', '960x480': 'Echo Show 5 (960 × 480 dp)', custom: 'Custom size' };
/** A custom screen size in dp, kept to what a kiosk can be. */
const dp = (v, d) => Math.min(2560, Math.max(320, Math.round(Number(v)) || d));
const THEMES = { picardBlue: 'LCARS Picard [LCARdS Blue Accent]', picard: 'LCARS Picard I', classic: 'LCARS Classic', tng: 'LCARS TNG', lcards: 'LCARdS defaults (no theme)' };
const TEXT = {
  short: { cmd: 'Turn on the kitchen lights', ans: 'Turned on the kitchen lights.', tools: ['Turned on Kitchen'] },
  long: { cmd: 'What is the weather like this week and do I need to water the garden', ans: 'This week starts mild at 14 degrees with light rain on Tuesday and Wednesday, about 12 millimetres in total. Thursday clears up and the weekend reaches 19 degrees, dry and sunny. With the rain midweek the garden should be fine until Friday; I would water on Saturday morning. Would you like a reminder?', tools: ['Read weather.home forecast', 'Read sensor.garden_moisture', 'Looked up the calendar'] },
};

const presetsFor = (look) => Object.values(PRESETS).filter((p) => FRAMES[p.frame].look === look);
const framesFor = (look) => Object.entries(FRAMES).filter(([, f]) => f.look === look);

/** Every preset, full screen first, for the All presets view. */
const ALL = Object.entries(PRESETS).map(([key, p]) => ({ key, ...p, look: FRAMES[p.frame].look, era: FRAMES[p.frame].era }))
  .sort((a, b) => (a.look === b.look ? 0 : a.look === 'full' ? -1 : 1));
const gridCanvases = [];

const view = reactive({ speaker: 'name', mode: 'one', look: 'full', screen: '1005x600', customW: 1280, customH: 720, turn: 'cycle', theme: 'picardBlue', alert: '', text: 'long' });
const blank = () => ({ preset: '', frame: 'From preset', ...Object.fromEntries(PARTS.full.map(([k]) => [k, 'From preset'])) });
const settings = reactive({
  full: { ...blank(), preset: 'Comm wave', numbers: true, title: 'VOICE INTERFACE' },
  docked: { ...blank(), preset: 'Header bar' },
  colours: Object.fromEntries(COLOURS.flatMap(([key]) => [[key, 'From dashboard'], [key + '_custom', '#ffffff']])),
});
/** Kiosk Satellite's own Voice Satellite options that change the skin (Appearance, Conversation). */
const KS_DEFAULTS = { background: -1, textSize: 100, reactive: true, showCommand: true, showAnswer: true, showTools: true };
const ks = reactive({ ...KS_DEFAULTS });
/** The plugin's Who is talking settings (Ground Control Voice Match). */
const who = reactive({ show: true });
const KS_TITLES = { background: 'Background', textSize: 'Text size', reactive: 'Reactive activity bar', showCommand: 'Show what you said', showAnswer: 'Show the answer', showTools: 'Show tool use' };
const look = computed(() => settings[view.look]);
const preset = computed(() => presetsFor(view.look).find((p) => p.name === look.value.preset) ?? presetsFor(view.look)[0]);
const frameKey = computed(() => framesFor(view.look).find(([, f]) => f.name === look.value.frame)?.[0] ?? preset.value.frame);
const partOptions = (kind, key) => ['From preset', ...(HIDEABLE.includes(key) ? ['Hidden'] : []), ...Object.values(TITLES[kind])];
const colourOptions = ['From dashboard', ...COLOURS.slice(0, 8).map(([, t]) => t), 'Custom'];

/** The module key for one slot of the frame drawn, or null (SkinConfig.module). */
function moduleFor(fk, slotName, sl) {
  const setting = slotName === (MAIN_LEVEL[fk] ?? 'level') ? 'level' : slotName;
  const over = look.value[setting];
  if (over === 'Hidden') return sl.optional ? null : sl.def;
  const kind = sl.kinds[0];
  const key = Object.entries(TITLES[kind]).find(([, t]) => t === over)?.[0];
  if (key && REG[kind][key]) return key;
  const fromPreset = preset.value.frame === fk ? preset.value.slots[slotName] : null;
  return fromPreset && REG[kind][fromPreset] ? fromPreset : sl.def;
}

/** Settings that differ from the plugin's defaults, as Kiosk Satellite names them. */
const changed = computed(() => {
  const out = [];
  if (view.look !== 'full') out.push(['Voice Satellite', 'Overlay mode', 'Docked']);
  if (!who.show) out.push(['Who is talking', 'Show who is talking', 'off']);
  for (const [k, t] of Object.entries(KS_TITLES)) {
    if (ks[k] === KS_DEFAULTS[k]) continue;
    out.push(['Voice Satellite', t, typeof ks[k] === 'boolean' ? (ks[k] ? 'on' : 'off') : String(ks[k])]);
  }
  for (const lk of ['full', 'docked']) {
    const s = settings[lk], group = lk === 'full' ? 'Full screen' : 'Docked';
    if (s.preset !== (lk === 'full' ? 'Comm wave' : 'Header bar')) out.push([group, 'Preset', s.preset]);
    // the parts apply only with "Change parts of the preset" on (plugin 2026.12.0-dev.4)
    const parts = [...(s.frame !== 'From preset' ? [[group, 'Frame', s.frame]] : []),
      ...PARTS[lk].filter(([k]) => s[k] !== 'From preset').map(([k, t]) => [group, t, s[k]])];
    if (parts.length) out.push([group, 'Change parts of the preset', 'on'], ...parts);
    if (lk === 'full' && !s.numbers) out.push([group, 'Number decoration', 'off']);
    if (lk === 'full' && s.title.trim().toUpperCase() !== 'VOICE INTERFACE') out.push([group, 'Title', s.title.trim().toUpperCase() || 'VOICE INTERFACE']);
  }
  for (const [key, t] of COLOURS) {
    const v = settings.colours[key];
    if (v !== 'From dashboard') out.push(['Colours', t, v === 'Custom' ? settings.colours[key + '_custom'] : v]);
  }
  return out;
});

const canvas = ref(null);
const wrap = ref(null);
let raf = 0, visible = true, observer = null;
const hist = [];
let lvl = 0, avg = 0, last = 0, start = 0, lastState = '', since0 = 0;

function draw(now) {
  raf = requestAnimationFrame(draw);
  if (!visible || !wrap.value || (view.mode === 'one' && !canvas.value)) return;
  start ||= now; last ||= now;
  const dt = Math.min(0.1, (now - last) / 1000), t = (now - start) / 1000;
  last = now;
  let state = view.turn;
  if (state === 'cycle') { const ph = t % 22; state = ph < 4 ? 'listening' : ph < 8 ? 'processing' : ph < 19 ? 'responding' : 'idle'; }
  if (state !== lastState) { lastState = state; since0 = t; }
  const talking = state === 'listening' || state === 'responding' || state === 'announcement';
  const raw = talking && ks.reactive ? Math.max(0, 0.32 + 0.3 * Math.sin(t * 7) * Math.sin(t * 2.3) + 0.14 * Math.sin(t * 17)) : 0;
  lvl += (raw - lvl) * Math.min(1, dt * 18); avg += (lvl - avg) * Math.min(1, dt * 2);
  hist.push(lvl); if (hist.length > 600) hist.shift();
  const base = TEXT[view.text], since = t - since0;
  const txt = { cmd: ks.showCommand ? base.cmd : '', ans: ks.showAnswer ? base.ans : '', tools: ks.showTools ? base.tools : [] };
  const s = {
    t, dt, state, lvl, avg, hist, bg: ks.background < 0 ? 0.86 : ks.background / 100, sc: ks.textSize / 100, streaming: state === 'responding' && since * 30 < txt.ans.length,
    cmd: state === 'announcement' ? '' : state === 'listening' ? txt.cmd.slice(0, Math.floor(since * 18)) : txt.cmd,
    ans: state === 'listening' || state === 'processing' ? '' : state === 'responding' ? txt.ans.slice(0, Math.floor(since * 30)) : txt.ans,
    tools: state === 'listening' ? [] : state === 'processing' ? txt.tools.slice(0, Math.floor(since / 1.2)) : txt.tools,
    // Ground Control names the speaker about a second into the command
    speaker: who.show && view.speaker && state !== 'idle' && !(state === 'listening' && since < 1) ? 'Ana' : '',
    speakerColor: view.speaker === 'gc' ? '#e8a33d' : null,
  };
  const [W, H] = view.screen === 'custom' ? [dp(view.customW, 1280), dp(view.customH, 720)] : view.screen.split('x').map(Number);
  const p = applyColours(palette(view.theme, view.alert), settings.colours);
  const o = { title: (settings.full.title.trim() || 'VOICE INTERFACE').toUpperCase(), decor: settings.full.numbers };
  if (view.mode === 'all') {
    ALL.forEach((pr, i) => {
      const cv = gridCanvases[i];
      if (!cv) return;
      const f = FRAMES[pr.frame];
      // A docked bar gets a short canvas round it rather than a whole screen
      const h = f.look === 'docked' ? f.layout(W, H, o).bh + 48 : H;
      paint(cv, cv.parentElement.clientWidth, W, h, pr.frame, (name, sl) => pr.slots[name] ?? sl.def, p, o, s);
    });
    return;
  }
  const fk = frameKey.value;
  paint(canvas.value, wrap.value.clientWidth, W, H, fk, (name, sl) => moduleFor(fk, name, sl), p, o, s);
}

/** Draw one frame and its parts onto a canvas cssW wide, laid out at W x H dp. */
function paint(cv, cssW, W, H, fk, moduleKey, p, o, s) {
  const scale = cssW / W, dpr = (window.devicePixelRatio || 1) * scale;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = cssW + 'px'; cv.style.height = H * scale + 'px';
  }
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  const f = FRAMES[fk], g = f.layout(W, H, o);
  s.nameOnState = !g.slots.command; // no command place: the state names the speaker
  try {
    f.draw(c, W, H, s, p, g, o);
    for (const [name, sl] of Object.entries(g.slots)) {
      if (!sl) continue;
      const key = moduleKey(name, sl);
      const mod = key && REG[sl.kinds[0]][key];
      if (!mod) continue;
      c.save(); c.beginPath(); c.rect(sl.x, sl.y, sl.w, sl.h); c.clip(); mod.draw(c, sl, s, p); c.restore();
    }
  } catch (e) { console.error('[VoiceSkinPreview]', e); }
}

/** Open a preset from the All presets view, with its own settings. */
function pick(pr) {
  view.look = pr.look;
  settings[pr.look].preset = pr.name;
  settings[pr.look].frame = 'From preset';
  view.mode = 'one';
}

function onPreset() { look.value.frame = 'From preset'; }
function reset() {
  Object.assign(settings.full, { ...blank(), preset: 'Comm wave', numbers: true, title: 'VOICE INTERFACE' });
  Object.assign(settings.docked, { ...blank(), preset: 'Header bar' });
  for (const [key] of COLOURS) settings.colours[key] = 'From dashboard';
  Object.assign(ks, KS_DEFAULTS);
  who.show = true;
  view.look = 'full';
}

onMounted(() => {
  observer = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  observer.observe(wrap.value);
  document.fonts.load('20px Antonio').finally(() => { raf = requestAnimationFrame(draw); });
});
onUnmounted(() => { cancelAnimationFrame(raf); observer?.disconnect(); });
</script>

<template>
  <div class="vsp">
    <div class="vsp-bar">
      <label>View
        <select v-model="view.mode"><option value="one">One screen</option><option value="all">All presets</option></select>
      </label>
      <label>Screen
        <select v-model="view.screen"><option v-for="(t, k) in SCREENS" :key="k" :value="k">{{ t }}</option></select>
      </label>
      <label v-if="view.screen === 'custom'">Width × height (dp)
        <span class="vsp-size">
          <input v-model.lazy="view.customW" type="number" min="320" max="2560" aria-label="Width in dp">
          <span>×</span>
          <input v-model.lazy="view.customH" type="number" min="320" max="2560" aria-label="Height in dp">
        </span>
      </label>
      <label>Turn
        <select v-model="view.turn">
          <option value="cycle">Play a turn</option><option value="listening">Listening</option><option value="processing">Processing</option>
          <option value="responding">Responding</option><option value="announcement">Announcement</option><option value="idle">Idle</option>
        </select>
      </label>
      <label>Answer length
        <select v-model="view.text"><option value="long">Long</option><option value="short">Short</option></select>
      </label>
      <label>Who is talking
        <select v-model="view.speaker">
          <option value="">Nobody known</option>
          <option value="name">Ana (Who is talking colour)</option>
          <option value="gc">Ana (Ground Control colour)</option>
        </select>
      </label>
      <label>Dashboard theme
        <select v-model="view.theme"><option v-for="(t, k) in THEMES" :key="k" :value="k">{{ t }}</option></select>
      </label>
      <label>Alert mode
        <select v-model="view.alert"><option value="">Green (none)</option><option value="red">Red</option><option value="yellow">Yellow</option><option value="blue">Blue</option><option value="gray">Gray</option><option value="black">Black</option></select>
      </label>
    </div>

    <div ref="wrap">
      <div v-if="view.mode === 'one'" class="vsp-screen"><canvas ref="canvas" role="img" :aria-label="`Voice skin preview: ${look.preset}`" /></div>
      <template v-else>
        <template v-for="lk in ['full', 'docked']" :key="lk">
          <p class="vsp-group">{{ lk === 'full' ? 'Full screen' : 'Docked' }}</p>
          <div class="vsp-grid" :class="{ 'vsp-grid-docked': lk === 'docked' }">
            <template v-for="(pr, i) in ALL" :key="pr.key">
              <button v-if="pr.look === lk" type="button" class="vsp-cell" :title="`Open ${pr.name}`" @click="pick(pr)">
                <span class="vsp-screen"><canvas :ref="(el) => { gridCanvases[i] = el; }" role="img" :aria-label="`Voice skin preset ${pr.name}`" /></span>
                <span class="vsp-cap"><strong>{{ pr.name }}</strong> · {{ pr.era }}</span>
              </button>
            </template>
          </div>
        </template>
      </template>
    </div>

    <div class="vsp-groups">
      <fieldset>
        <legend>Voice Satellite</legend>
        <label>Overlay mode
          <select v-model="view.look"><option value="full">Full screen</option><option value="docked">Docked</option></select>
        </label>
        <label>Background: {{ ks.background < 0 ? 'skin default' : ks.background }}
          <input v-model.number="ks.background" type="range" min="-1" max="100" step="1">
        </label>
        <label>Text size: {{ ks.textSize }}
          <input v-model.number="ks.textSize" type="range" min="50" max="200" step="5">
        </label>
        <label class="vsp-check"><input v-model="ks.reactive" type="checkbox"> Reactive activity bar</label>
        <label class="vsp-check"><input v-model="ks.showCommand" type="checkbox"> Show what you said</label>
        <label class="vsp-check"><input v-model="ks.showAnswer" type="checkbox"> Show the answer</label>
        <label class="vsp-check"><input v-model="ks.showTools" type="checkbox"> Show tool use</label>
      </fieldset>
      <fieldset>
        <legend>Who is talking</legend>
        <label class="vsp-check"><input v-model="who.show" type="checkbox"> Show who is talking</label>
      </fieldset>
      <fieldset>
        <legend>{{ view.look === 'full' ? 'Full screen' : 'Docked' }}</legend>
        <label>Preset
          <select v-model="look.preset" @change="onPreset"><option v-for="p in presetsFor(view.look)" :key="p.name">{{ p.name }}</option></select>
        </label>
        <label>Frame
          <select v-model="look.frame"><option>From preset</option><option v-for="[k, f] in framesFor(view.look)" :key="k">{{ f.name }}</option></select>
        </label>
        <label v-for="[k, t, kind] in PARTS[view.look]" :key="k">{{ t }}
          <select v-model="look[k]"><option v-for="o in partOptions(kind, k)" :key="o">{{ o }}</option></select>
        </label>
        <template v-if="view.look === 'full'">
          <label class="vsp-check"><input v-model="settings.full.numbers" type="checkbox"> Number decoration</label>
          <label>Title <input v-model="settings.full.title" type="text" maxlength="40"></label>
        </template>
      </fieldset>
      <fieldset>
        <legend>Colours</legend>
        <label v-for="[key, t] in COLOURS" :key="key">{{ t }}
          <span class="vsp-colour">
            <select v-model="settings.colours[key]"><option v-for="o in colourOptions" :key="o">{{ o }}</option></select>
            <input v-if="settings.colours[key] === 'Custom'" v-model="settings.colours[key + '_custom']" type="color" :aria-label="`${t}: custom colour`">
          </span>
        </label>
      </fieldset>
    </div>

    <div class="vsp-out">
      <strong>Settings to set in Kiosk Satellite</strong>
      <button type="button" @click="reset">Reset</button>
      <p class="vsp-where">Voice Satellite settings are under Voice Satellite &gt; Appearance and Conversation on the kiosk; the others under Remote Admin &gt; Plugin Manager &gt; LCARdS Voice Skin.</p>
      <p v-if="!changed.length">None: these are the defaults.</p>
      <ul v-else><li v-for="[g, t, v] in changed" :key="g + t">{{ g }} › {{ t }}: <code>{{ v }}</code></li></ul>
    </div>
  </div>
</template>

<style scoped>
.vsp { margin: 20px 0; padding: 16px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg-soft); }
.vsp label { display: flex; flex-direction: column; gap: 4px; font-size: 0.8rem; color: var(--vp-c-text-2); }
.vsp select, .vsp input[type="text"], .vsp input[type="number"] { padding: 4px 6px; border: 1px solid var(--vp-c-divider); border-radius: 6px; background: var(--vp-c-bg); color: var(--vp-c-text-1); font-size: 0.85rem; }
.vsp-bar { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 10px 14px; margin-bottom: 12px; }
/* A stand-in dashboard behind the skin, so Background shows how much comes through */
.vsp-screen { border-radius: 8px; overflow: hidden; background: repeating-linear-gradient(135deg, var(--vp-c-default-3) 0 24px, var(--vp-c-bg-alt) 24px 48px); }
.vsp-screen { display: block; }
.vsp-screen canvas { display: block; }
.vsp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 12px; }
.vsp-grid-docked { grid-template-columns: repeat(auto-fill, minmax(420px, 1fr)); }
.vsp-group { margin: 4px 0 8px; font-weight: 600; color: var(--vp-c-text-1); }
.vsp-group + .vsp-grid ~ .vsp-group { margin-top: 18px; }
.vsp-cell { display: flex; flex-direction: column; gap: 6px; padding: 0; border: 0; background: none; text-align: left; cursor: pointer; color: var(--vp-c-text-2); font-size: 0.8rem; }
.vsp-cell:hover .vsp-screen, .vsp-cell:focus-visible .vsp-screen { outline: 2px solid var(--vp-c-brand-1); }
.vsp-cap strong { color: var(--vp-c-text-1); }
.vsp-groups { display: grid; gap: 14px; margin-top: 14px; }
.vsp fieldset { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px 14px; margin: 0; padding: 10px 12px 12px; border: 1px solid var(--vp-c-divider); border-radius: 8px; }
.vsp legend { padding: 0 6px; font-weight: 600; color: var(--vp-c-text-1); }
.vsp .vsp-check { flex-direction: row; align-items: center; align-self: end; }
.vsp-size { display: flex; gap: 6px; align-items: center; }
.vsp-size input { width: 0; flex: 1; }
.vsp-colour { display: flex; gap: 6px; align-items: center; }
.vsp-colour select { flex: 1; min-width: 0; }
.vsp-colour input[type="color"] { width: 32px; height: 28px; padding: 0; border: 1px solid var(--vp-c-divider); border-radius: 6px; background: none; }
.vsp-out { margin-top: 14px; font-size: 0.85rem; }
.vsp-out button { margin-left: 12px; padding: 2px 12px; border: 1px solid var(--vp-c-brand-1); border-radius: 999px; color: var(--vp-c-brand-2); font-size: 0.8rem; }
.vsp-out button:hover { background: var(--vp-c-brand-soft); }
.vsp-where { color: var(--vp-c-text-2); font-size: 0.8rem; }
.vsp input[type="range"] { width: 100%; accent-color: var(--vp-c-brand-1); }
.vsp-out ul, .vsp-out p { margin: 6px 0 0; }
</style>
