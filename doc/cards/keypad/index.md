---
description: "Keypad card: LCARS keys that type a code or number and send it once, to an alarm panel, a lock, a text or number entity, or an action."
---

# Keypad Card

`custom:lcards-keypad`

**A grid of LCARS keys that type an entry and send it once: a code to an alarm panel or a lock, or a value to a text or number entity.** The readout at the top shows the entry as dots. Until it is sent, the entry stays on the card: it is never written to the config or the logs.

- The keypad is built like the [select menu](../select-menu/): each key is a real [button card](../button/), and the select menu's `grid`, `style`, `button_template` and `rules` keys work here too. A [keypad preset](#look) sets the whole look.
- A key press plays a sound and a short pulse; a refused entry shakes the readout and shows DENIED. With the keypad focused, the keyboard types as well: digits and letters that have a key, Backspace, Escape to clear and Enter to send.

::: tip Try it
- The card editor has tabs for where the entry goes, the keys, the grid and the style, with a live preview.
- **Key shape** on its Config tab puts any button preset on every key.
- On its Keys tab, **Your own** turns the built-in set into a list you can change key by key, and **Full style…** opens the button editor for one kind of key or for one key.
- The [Playground](./playground) lets you edit keypad YAML here in the docs and see the result.
:::

---

## Quick Start

**A phone keypad that arms and disarms an alarm panel with a four-digit code.** ENT disarms an armed alarm and arms a disarmed one (away by default).

- `max_length` gives the readout a slot for each digit and stops typing at four.
- A wrong code is refused by Home Assistant: the readout shows DENIED and shakes, and the entry clears.

```yaml live
type: custom:lcards-keypad
entity: alarm_control_panel.lcards_test_alarm
max_length: 4
```

---

## keys

**Which keys the keypad has and in what order: a built-in set by name, or your own list.** The keys fill the grid in reading order.

- The built-in sets fill three columns; the table below lists their keys. `phone` and `calculator` differ only in which row of digits is on top.
- In your own list, a plain value is a key that types itself; an object is a key with a `role` (CLR, ENT, the readout ...), its own label, look or action. Quote digits (`"1"`), as YAML reads a bare `1` as a number and `y` or `n` as yes or no.
- A list of your own keeps the three columns unless you set `grid.columns`.
- The keys that send the entry are called send keys here: ENT, and the arm and disarm keys.
- A built-in set cannot be changed key by key. Change every key of one kind with [roles](#roles), or write your own list to change one key.

| Set | Keys, row by row |
|-----|------------------|
| `phone` | the readout; 1 2 3; 4 5 6; 7 8 9; CLR 0 ENT |
| `calculator` | the readout; 7 8 9; 4 5 6; 1 2 3; CLR 0 ENT |
| `alarm` | the readout; 1 2 3; 4 5 6; 7 8 9; CLR 0 DEL; then the ARM HOME, ARM AWAY and DISARM keys (no ENT) |

```yaml live
# The alarm set: arm and disarm keys under the digits
type: custom:lcards-keypad
entity: alarm_control_panel.lcards_test_alarm
keys: alarm
max_length: 4
```

```yaml live
# Your own keys: four columns, a wide send key
type: custom:lcards-keypad
entity: input_text.lcards_test_code
mask: false
grid:
  columns: 4
keys:
  - role: readout
    span: 4
  - "1"
  - "2"
  - "3"
  - A
  - "4"
  - "5"
  - "6"
  - B
  - role: clear
  - "0"
  - role: enter
    label: SEND
    span: 2
```

```yaml live
# One key of its own: the 5 as an object, with a button preset and a colour
type: custom:lcards-keypad
entity: input_text.lcards_test_code
mask: false
keys:
  - role: readout
    span: 3
  - "4"
  - value: "5"
    preset: lozenge
    color: var(--lcars-alert-yellow)
  - "6"
  - role: clear
  - "0"
  - role: enter
```

```yaml live
# An action key that follows what it switches: LIGHTS toggles the lights whatever is typed
# and is lit while they are on
type: custom:lcards-keypad
entity: input_text.lcards_test_code
mask: false
keys:
  - role: readout
    span: 3
  - "1"
  - "2"
  - "3"
  - role: clear
  - role: enter
  - label: LIGHTS
    entity: input_boolean.lcards_test_lights
    tap_action:
      action: toggle
      entity: input_boolean.lcards_test_lights
    style:
      card:
        color:
          background:
            active: var(--lcars-alert-yellow)
            inactive: var(--lcards-gray)
```

::: details More about keys
- **Roles:** what a key does. `digit` types its value (the default). `clear` (CLR) empties the entry and `backspace` (DEL) deletes the last character. `enter` (ENT) sends. `readout` shows the entry. `arm_home`, `arm_away`, `arm_night`, `arm_vacation` and `disarm` send the entry to an alarm panel with that action. `action` runs the key's own `tap_action`.
- **Labels:** a digit key shows its value; the other roles show CLR, DEL, ENT, ARM HOME and so on unless the key or its [role](#roles) gives a `label`.
- **Placing keys:** `span` makes a key wider; with `grid.grid-template-areas` an `area` puts it in a named area.
- **Action keys:** a key with a `tap_action` and no `role` is an action key. It works whatever is typed and leaves the entry alone.
- **A key's own entity:** every key follows the card's `entity` (when it has one) for colours by state. A key can name its own `entity` instead, which is most useful on an action key: the light it switches. The state shows through a [state colour map](../../core/colours) in the key's `style` (`active` while on, `inactive` while off), as in the example above.
- **Per-key settings:** the table below lists them. Every row after `keys` is a field of one key in your own list.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `keys` | string / list | `phone` | `phone`, `calculator` or `alarm`, or your own list of keys in grid order |
| `value` | string | required on a digit key | What a digit key types (a plain value in the list is short for it) |
| `label` | string | the value; CLR, DEL, ENT, ARM HOME ... for the other roles | The key's text |
| `role` | string | `digit` | What the key does (see More about keys) |
| `icon` | string | - | An icon on the key (`mdi:...`); a [role](#roles) can give one to all its keys |
| `color` | string | its role's colour, else the next of the key colours | The key's own colour: its fill, or its outline and label when its button preset has no fill |
| `preset` | string | its role's `preset`, else the one every key has | A [button preset](../../core/presets) for this key alone |
| `text` | object | its role's | Text fields of this key (`label`, `code`), as on a button |
| `code` | string | a number of its own | The small number in the key's corner, shown with `decorations: true` |
| `entity` | string | the card's | The entity any key follows for colours by state |
| `span` | number | `1` | Grid columns the key spans |
| `area` | string | - | The grid area the key goes in |
| `style` | object | - | The key's own [style](../select-menu/styles#style), over the card's |
| `animations` | list | a short pulse on tap | The key's own [animations](../../core/animations) |
| `entrance` | object | - | `order` puts the key first in the entrance, `skip` leaves it out |
| `tap_action` | object | - | What an `action` key does: an [action](../../core/actions) |
| `hold_action`, `double_tap_action` | object | - | The key's hold and double-tap [actions](../../core/actions) |

---

## Where the Entry Goes

**The send keys pass the entry to the card's entity, by what kind of entity it is, or to an action of your own.**

- An `alarm_control_panel` takes the entry as its code: ENT disarms an armed alarm and arms a disarmed one with `arm_mode`; the arm and disarm keys run their own action.
- A `lock` takes it as its code: ENT unlocks a locked lock and locks an unlocked one.
- An `input_text` or `text` entity is set to the entry; an `input_number` or `number` entity to the entry as a number.
- `submit_action` sends the entry to an action instead, a script that checks a code for example, with the entry in its data under `entry_key`.

```yaml live
# Set a number helper: 7 ENT sets it to 7, 99 is out of range and refused
type: custom:lcards-keypad
entity: input_number.lcards_test_stage
keys: calculator
mask: false
max_length: 2
```

This example sends the entry to a script, so it needs a script of yours in Home Assistant and cannot run here:

```yaml
type: custom:lcards-keypad
submit_action:
  perform_action: script.check_door_code
  data:
    door: front
entry_key: pin
```

::: details More about sending
- **Refused:** when Home Assistant refuses the action (a wrong code, a value out of range, a script that fails) or the entity cannot take an entry, the readout shows `denied_text`, the refused sound plays and the entry clears.
- **Accepted:** when Home Assistant takes the action, the accepted sound plays and the entry clears.
- **What counts as refused:** the keypad only knows whether the action ran. An alarm made with a template takes any code without an error and just stays as it is on a wrong one, so no DENIED shows there.
- **Alarm states:** ENT arms an alarm that is `disarmed` and disarms it in every other state (armed, arming, pending, triggered).
- **With `submit_action`:** `entity` is optional then. Keep it for the arm and disarm keys and for key colours by state.
- **One send at a time:** a send key does nothing while an earlier send is still on its way. A send key pressed with nothing typed also does nothing for one second after a send. So a double press cannot arm what it just disarmed.
- **Privacy:** the card never writes the entry to its config or its logs. What it is sent to still sees it: a text or number helper keeps it as its state (and in its history), and a script receives it in its data.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `entity` | string | needed unless `submit_action` is set | Where the entry goes: an alarm panel, a lock, `input_text`, `text`, `input_number` or `number` |
| `entity_key` | string | - | A console key that holds the entity id to use in place of `entity`: see [An Entity From a Key](../../core/console-state#an-entity-from-a-key) |
| `arm_mode` | string | `away` | How ENT arms a disarmed alarm: `home`, `away`, `night` or `vacation` |
| `submit_action` | object | - | An action to send the entry to instead of the entity: `perform_action`, `data`, `target` |
| `entry_key` | string | `code` | The `submit_action` data key the entry goes in |

---

## Entry

**How long an entry can be, how the readout shows it and when it clears.**

- `mask` shows a dot per character by default; a string is shown in place of each character, and `false` shows the entry as typed.
- `auto_submit` sends the entry as soon as it reaches `max_length` (so it needs one), with no ENT press.
- An entry left alone for `clear_after` seconds clears, so a half-typed code does not wait for the next person.

```yaml live
# Sent on the fourth digit, shown as stars
type: custom:lcards-keypad
entity: alarm_control_panel.lcards_test_alarm
max_length: 4
auto_submit: true
mask: "*"
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `max_length` | number | - | Longest entry; the readout shows a slot for each character |
| `auto_submit` | boolean | `false` | Send the entry as soon as it reaches `max_length` |
| `mask` | boolean / string | `true` | `true` a dot per character, a string that character, `false` the entry itself |
| `clear_after` | number | `30` | Seconds without a key press before the entry clears; `0` keeps it |
| `denied_text` | string | `DENIED` | What the readout shows for a moment when the entry is refused |

---

## Look

**A keypad preset sets the whole look: the keys' shape and text, the colours they take in turn, the readout and the keys with a role.** You then change parts of it, from every key down to one key.

- `preset` picks the keypad preset: `blocks` (the default), `pills`, `outline` or `tiles`.
- `colors` replaces the colours the keys take in turn: the first key the first colour, the next key the next, and so on round the list. Keys whose role has a colour of its own in the preset (CLR, DEL and ENT) keep it; the arm keys take colours in turn like the digits.
- `button_template` is shared by every key, as on the [select menu](../select-menu/styles#button-template). Its `preset` gives the keys another [button preset](../../core/presets); its `style` and `text` change them all.
- `button_template.text.label.position` moves every label: `top-left`, `top-center`, `top-right`, `center-left`, `center`, `center-right`, `bottom-left`, `bottom-center` or `bottom-right`.
- `button_template.text.label.font_size_percent` sizes every label, in per cent of the key's height (42 unless the preset says otherwise).
- `decorations: true` adds a small number to each key's corner, as on LCARS panels. It is off by default; the number is made up for each key unless the key gives its own `code`.

```yaml live
# The pills preset
type: custom:lcards-keypad
entity: alarm_control_panel.lcards_test_alarm
preset: pills
max_length: 4
```

```yaml live
# The outline preset: each key's colour is on its border and its label
type: custom:lcards-keypad
entity: alarm_control_panel.lcards_test_alarm
preset: outline
max_length: 4
```

```yaml live
# The tiles preset in two colours
type: custom:lcards-keypad
entity: alarm_control_panel.lcards_test_alarm
preset: tiles
max_length: 4
colors:
  - var(--lcars-african-violet)
  - var(--lcars-peach)
```

```yaml live
# Blocks with another button preset on every key, the label moved to the left
type: custom:lcards-keypad
entity: alarm_control_panel.lcards_test_alarm
max_length: 4
button_template:
  preset: bullet
  text:
    label:
      position: center-left
```

::: details More about the look
- **Layers:** the keypad preset, then `button_template`, then `style`, then `roles`, then a key's own settings, then rules. A later layer wins over an earlier one. `colors` belongs to the first layer (it replaces the preset's colours); a role's `color` and `preset` belong to `roles`, a key's to the key.
- **Another button preset on a key:** it can come from `button_template.preset`, a role's `preset` or a key's `preset`. The key then has that preset's shape, and loses the shape the keypad preset gave it (on `outline`, the border). Its colour stays: on its fill, or on its border and label when the new preset has no fill.
- **The readout** is a display, not a key: `button_template` and `style` leave it alone. Change it under `roles.readout`.
- **Animations:** every key has a short pulse on tap. The readout shakes when an entry is refused and brightens once when it is accepted. Replace them with a list of [animations](../../core/animations) under `button_template.animations` (every key), a role's `animations` or a key's; the readout's use the `on_denied` and `on_accepted` [triggers](../../core/animations/triggers).
- **Grid:** the presets use three columns; `grid` works as on the [select menu](../select-menu/layout#grid).
- **Theme:** the presets' colours are the theme tokens under `components.keypad`.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `preset` | string | `blocks` | The keypad preset: `blocks`, `pills`, `outline` or `tiles` |
| `colors` | list | the preset's | Colours the keys take in turn |
| `decorations` | boolean | `false` | Show a small number in each key's corner |
| `button_template` | object | - | Settings every key shares, with a button `preset`: see [button template](../select-menu/styles#button-template) |
| `style` | object | - | Style of every key: see [style](../select-menu/styles#style) |
| `grid` | object | three columns | How the keys are arranged: see [grid](../select-menu/layout#grid) |

---

## roles

**Settings for every key of one role: a label, an icon, a colour, or a whole style.** Use it to make the arm keys stand out or to restyle the readout, without writing your own key list. Settings for a role do nothing when the key set has no key of that role: the arm keys are in `keys: alarm`, not in `phone`.

- The role names are the ones under [keys](#keys); `digit` is every key that types.
- `color` is the role's colour: the keys' fill, or their outline and label when their button preset has no fill (the `outline` keypad preset, or a key you give the `outline` button preset). Use `style` for anything more specific.
- `preset` gives the role's keys a [button preset](../../core/presets) of their own. They take that preset's shape, and their colour becomes its fill (or its outline, for a preset with no fill).
- A colour can follow the entity: the keys take the card's `entity`, so a [state colour map](../../core/colours) works on a key (`active` while an alarm is armed, `inactive` while disarmed, or a state by name).
- An `icon` shows beside the label; set `label: ""` for an icon alone, centred on the key.

```yaml live
# ARM HOME and ARM AWAY in their own colours; DISARM is lit while the alarm is armed (active)
type: custom:lcards-keypad
entity: alarm_control_panel.lcards_test_alarm
keys: alarm
max_length: 4
roles:
  arm_home:
    icon: mdi:home-lock
    color: var(--lcars-alert-yellow)
  arm_away:
    icon: mdi:lock
    color: var(--lcars-alert-red)
  disarm:
    style:
      card:
        color:
          background:
            active: var(--lcars-alert-blue)
            inactive: var(--lcards-gray)
```

```yaml live
# Outlined keys: the roles' colours land on the outline and the label
type: custom:lcards-keypad
entity: alarm_control_panel.lcards_test_alarm
preset: outline
max_length: 4
roles:
  enter:
    color: var(--lcars-alert-yellow)
  clear:
    color: var(--lcars-alert-red)
```

```yaml live
# Keys of one role with a button preset of their own: a filled CLR tab and an outlined ENT
type: custom:lcards-keypad
entity: alarm_control_panel.lcards_test_alarm
max_length: 4
roles:
  clear:
    preset: toggle-tab
  enter:
    preset: outline
```

```yaml live
# A bigger readout in another colour
type: custom:lcards-keypad
entity: alarm_control_panel.lcards_test_alarm
max_length: 4
roles:
  readout:
    text:
      label:
        position: center
        font_size_percent: 80
        color: var(--lcars-alert-blue)
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `roles.<role>.label` | string | CLR, DEL, ENT; else the role in words (ARM HOME) | The text of the role's keys that set none |
| `roles.<role>.icon` | string | - | An icon on the role's keys that set none |
| `roles.<role>.color` | string | CLR, DEL and ENT: the preset's; other roles: the key colours in turn | The colour of the role's keys: their fill, or their outline and label when their button preset has no fill |
| `roles.<role>.preset` | string | - | A [button preset](../../core/presets) for the role's keys, in place of the one every key has |
| `roles.<role>.style` | object | - | The style of the role's keys, over the card's `style` |
| `roles.<role>.text` | object | - | Text fields of the role's keys (`label`, `code`), as on a button |
| `roles.<role>.animations` | list | a pulse on tap; the readout's shake and brighten | Animations of the role's keys |

---

## Sounds

**The keypad has three sound events of its own (accepted, refused, cleared), besides the tap sound of each key.** The [sound scheme](../../core/sounds) gives each one a default; `sounds` on the card changes or mutes them for this keypad.

- A value is the name of a sound from the [sounds page](../../core/sounds), as in the sound settings.
- Set an event to `null` to mute it on this keypad.
- CLR and the send keys play only their own sound, not the tap sound as well.

```yaml live
# Keep the accepted sound, mute the refused one
type: custom:lcards-keypad
entity: alarm_control_panel.lcards_test_alarm
max_length: 4
sounds:
  keypad_denied: null
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `sounds.keypad_accept` | string | from the scheme | Home Assistant accepted the entry |
| `sounds.keypad_denied` | string | from the scheme | The entry was refused |
| `sounds.keypad_clear` | string | from the scheme | CLR emptied the entry |
| `sounds.card_tap` | string | from the scheme | A key press (every card's tap sound); CLR and the send keys play their own sound instead |

---

## entrance

**With `entrance` set, the keys come on one after another each time the keypad is shown.** Without it they are simply there. It takes the [layout view's entrance](../layout-view/#entrance) settings, without the areas; a key's own `entrance` (`order`, `skip`) gives that key its turn.

```yaml live
type: custom:lcards-keypad
entity: alarm_control_panel.lcards_test_alarm
max_length: 4
entrance:
  preset: crt
  step: 50
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `entrance` | object | - | `preset`, `order`, `step`, `when` and the effect's `params`: see [entrance](../layout-view/#entrance) |

---

## Card Options

**The keypad's own top-level keys, with links to their sections.** The card also takes the keys every LCARdS card takes (`height`, `width`, `grid_options`, `id`, `tags`, `rules` ...): see [Common card properties](../common).

```yaml live
type: custom:lcards-keypad
entity: alarm_control_panel.lcards_test_alarm
keys: phone
max_length: 4
arm_mode: home
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `type` | string | required | `custom:lcards-keypad` |
| `entity` | string | - | Where the entry goes: see [Where the Entry Goes](#where-the-entry-goes) |
| `keys` | string / list | `phone` | The keys: see [keys](#keys) |
| `max_length`, `auto_submit`, `mask`, `clear_after`, `denied_text` | | | The entry: see [Entry](#entry) |
| `arm_mode`, `submit_action`, `entry_key` | | | Sending: see [Where the Entry Goes](#where-the-entry-goes) |
| `preset`, `colors`, `decorations`, `grid`, `style`, `button_template` | | | The look: see [Look](#look) |
| `roles` | object | - | Settings per key role: see [roles](#roles) |
| `sounds` | object | - | See [Sounds](#sounds) |
| `entrance` | object | - | See [entrance](#entrance) |
