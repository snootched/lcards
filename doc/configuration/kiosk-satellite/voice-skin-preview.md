---
aside: false
description: "Try the LCARdS Voice Skin for Kiosk Satellite live: every preset, part and colour setting, with a conversation playing, and the settings to copy to your kiosk."
---

# Voice Skin Preview

**Try the [Voice Skin](./voice-skin) before setting it up on a kiosk: pick a preset, change its parts and colours, and watch a conversation play.**

- The controls under the screen are the settings with the names Kiosk Satellite shows: **Voice Satellite** holds Kiosk Satellite's own [voice settings](./voice-skin#kiosk-satellite-settings) (overlay mode, background, text size), the other groups the plugin's. **Settings to set in Kiosk Satellite** lists the ones you changed, ready to copy to the kiosk.
- **Dashboard theme** and **Alert mode** stand in for the colours your dashboard gives the skin. On a kiosk they come from LCARdS itself.
- **Who is talking** shows how the name of the person talking appears, as Ground Control's Voice Match gives it.
- **View: All presets** plays every preset side by side; click one to open it with its settings.
- **Turn** plays a whole conversation (listening, processing, the answer, then idle) or holds one state. **Screen** shows the layout on other screen sizes, portrait included, or any size in dp with **Custom size**: a dp is a pixel divided by the screen's scale, so a 1920 × 1200 tablet at 2× scale is 960 × 600 dp.

<ClientOnly>
  <VoiceSkinPreview />
</ClientOnly>

::: details More about the preview
- **Same drawing:** the preview runs the plugin's own drawing code for frames and parts, at the same sizes, so the layout matches the kiosk.
- **Colours:** the alert modes here are an approximation; on a kiosk the skin gets the exact colours LCARdS computes.
- **Voice level:** the level here is simulated. On a kiosk it follows the microphone while you speak and the assistant's voice while it answers.
:::
