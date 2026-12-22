---
aside: false
---

# Keypad Playground

Edit the YAML and the card redraws as you type. Pick a starting point (an alarm keypad, role settings, or your own keys), then change the preset, the keys or the colours.

**You don't need to know the YAML to start:**

- **Quick settings** above the editor change the most common options for you.
- **Type in the editor** and it suggests the options that fit where your cursor is, with a short description. Press **Ctrl+Space** to see suggestions anywhere, and hover over a key to read what it does.
- **Options here** (under the editor) lists everything you can add at the cursor. **Insert** adds it at the right indent, and **Docs** opens its section in a new tab.

<ClientOnly>
  <CardDemo editable type="lcards-keypad" />
</ClientOnly>

## How the preview works

The preview is the real keypad card, the same code your dashboard runs. The docs site has no Home Assistant, so:

- **The sample alarm takes the code 1234** and refuses any other, as a real alarm panel does. A number helper refuses a value out of its range.
- **Entities get sample values.** The entities listed under the preview are always there, and any other entity id in your YAML gets a plausible value for its domain.
- **Icons** aren't drawn (Home Assistant provides them), and sounds are off.

Messages under the card show schema warnings for your YAML.

When it looks right, **Copy YAML** and paste it into your card's YAML editor, then swap in your own entities.
