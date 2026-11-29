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

If an LCARdS animation or screen effect stays stopped after the screensaver or an overlay is dismissed, treat it as an LCARdS bug: collect the diagnostics below and help the user file an issue.

## Settings that matter for LCARdS

| Setting | Recommended | Why |
|---|---|---|
| Pause dashboard during screensaver | on | saves most of the GPU and battery while the screensaver shows |
| Screensaver | Black, Clock or photos on slow tablets | Dim keeps every animation running |
| Keep connected in the background | on (default) | avoids reconnecting to Home Assistant after the screen turns off |
| Filter dashboard updates | off while a card doesn't update | it can hide entities that LCARdS reads through templates or data sources |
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
  - `navigator.userAgent`: the WebView version.
- **For an issue report,** ask for the App logs and Web Console logs, the tablet model, the Android System WebView version and the Kiosk Satellite version.
- **Chrome on the same tablet** has DevTools and runs the same browser engine, so it's useful to check whether a problem is in LCARdS at all. It doesn't pause for screensavers, so it won't reproduce problems that only happen around them.
