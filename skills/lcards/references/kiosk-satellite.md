# Wall tablets in Kiosk Satellite

Last checked: 2026-11-29, Kiosk Satellite 2026.11.37. Kiosk Satellite releases almost daily, so check https://github.com/jxlarrea/kiosk-satellite (`CHANGELOG.md`, issues) for anything newer before telling a user a behaviour is fixed or still there.

Use this file when a user shows LCARdS dashboards on a wall tablet in Kiosk Satellite and something looks wrong: animations that stop, effects that start and draw nothing, cards that stop updating, or slow screens.

## What it is

- **An Android kiosk app made only for Home Assistant dashboards** (with a voice satellite, screensavers, camera wake and a remote admin page). It installs from APKs at https://kiosksatellite.com/download/ and updates itself from GitHub. It is not built on Fully Kiosk Browser.
- **It shows the dashboard in the system Android WebView.** There is no other engine and no engine setting: on this app, "update Android System WebView" is the fix for rendering bugs (Play Store, then Settings > Apps to check the version).
- **Home Assistant sees it as an ESPHome device** (screen, brightness and screensaver controls, sensors, an Update entity). Automations can wake the screen or stop the screensaver through it.

## Screensavers pause the dashboard

- **Most screensavers stop the page drawing.** With "Pause dashboard during screensaver" on (the default), the Black, Clock and photo screensavers, the settings menu, the camera view and other full-screen overlays hide the dashboard, and the browser stops making frames. Animations pause and pick up again when the dashboard comes back.
- **The page isn't told.** The app keeps reporting the page as visible while it's paused, so code that waits for the page to become visible again doesn't fire. `window.__ksVisibilityMasked` is `true` while the dashboard is paused.
- **The Dim screensaver and the Home Assistant Dashboard screensaver keep the page drawing** at full rate, animations included. On a slow tablet, suggest an opaque screensaver over Dim.
- **The page has no keyboard focus until someone touches the screen.** That's normal here and not a fault.

**From LCARdS 2026.12, everything comes back at full speed within about two seconds** of the dashboard returning: backgrounds, astrometrics, anime.js loops, the Borg intro, and views opened again after an overlay page. Older versions could leave canvas backgrounds off for 5 to 30 minutes after a screensaver, show "3D view unavailable" after a graphics reset, draw no Borg intro on some tablets, or run at about 20 fps after an overlay page until a reload; the fix for all of these is updating LCARdS.

If an LCARdS animation or screen effect stays stopped after the screensaver or an overlay is dismissed on 2026.12 or later, treat it as an LCARdS bug: collect the diagnostics below and help the user file an issue.

## Android's animation settings

- **Android's "Remove animations" (Settings > Accessibility; "Reduce animations" on Samsung) doesn't reach the dashboard.** The WebView never reports it as `prefers-reduced-motion`, in Kiosk Satellite or in Chrome (checked on a Galaxy Tab A9+, WebView 158), so LCARdS keeps animating.
- **To calm a dashboard on a tablet,** change its config instead: fewer animated backgrounds, `fps:` caps on backgrounds, no looping `animations:`.

## Settings that matter for LCARdS

| Setting | Recommended | Why |
|---|---|---|
| Pause dashboard during screensaver | on | saves most of the GPU and battery while the screensaver shows |
| Screensaver | Black, Clock or photos on slow tablets | Dim keeps every animation running |
| Keep connected in the background | on (default) | avoids reconnecting to Home Assistant after the screen turns off |
| Filter dashboard updates | on (default) | sends the tablet only the updates for entities on the view. From LCARdS 2026.12 LCARdS reads entities by id, so the filter learns every entity it uses. Earlier versions switched the filter off for any view with an LCARdS card. A `[[[ ]]]` template that loops over `states` still switches it off: the Web Console then shows "Dashboard filtering disabled" with the reason |
| Legacy WebView renderer, Legacy renderer | off | only for old GPUs that crash at start; they cost frames |

## Collecting diagnostics

- **Browser DevTools can't attach** to Kiosk Satellite (`chrome://inspect` doesn't list it).
- **Use the remote admin instead:**
  - Turn on Remote Administration and set a password.
  - Open `http://<tablet-ip>:2324` from a computer and use the **Console** tab, a live console with a prompt that runs code in the dashboard. Settings > Logs > Web Console on the tablet does the same.
- **The console only shows text.** Objects show as `[object Object]`, so wrap values in `JSON.stringify(...)` when you ask the user to run something.
- **Things worth asking the user to run when an effect or animation stops:**
  - `JSON.stringify(await kioskSatellite.getKioskState())`: whether a screensaver or overlay is up and whether the screen is on;
  - `window.__ksVisibilityMasked`: whether the dashboard is paused;
  - `navigator.userAgent`: the WebView version;
  - for a Borg intro that draws nothing or freezes (LCARdS 2026.12 or later): `await window.lcards.debug.borg.report()`, the last five intros with a one-line verdict each (`OK`, `DRAWING ON TIMERS`, `NO WORKER FRAMES`, ...), the GPU and the WebView;
  - for a slow dashboard: `JSON.stringify(await window.lcards.debug.webgl.stats())` (the shared 3D context) and `JSON.stringify(window.lcards.debug.webgl.frameStats())` (time per background frame).
- **For an issue report,** ask for the App logs and Web Console logs, the tablet model, the Android System WebView version and the Kiosk Satellite version.
- **Chrome on the same tablet** has DevTools and runs the same browser engine, so it's useful to check whether a problem is in LCARdS at all. It doesn't pause for screensavers, so it won't reproduce problems that only happen around them.
