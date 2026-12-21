---
description: "LCARdS card actions: tap_action, hold_action and double_tap_action with toggle, perform-action, navigate, more-info, url and assist, plus hover effects and the cursor."
moved_anchors:
  action-object-options: /core/actions#action-keys
  hover-effects-cursor: /core/actions#hover-and-cursor
  double-tap-disambiguation: /core/actions#tap-hold-and-double-tap
---

# Actions

**What a card does when you tap it, hold it or double-tap it: toggle a light, run any Home Assistant action, open a dashboard, a page or a dialog.** Actions follow Home Assistant's own action model, so YAML from Home Assistant's cards works here too.

- A card takes up to three actions: `tap_action`, `hold_action` and `double_tap_action`. Each is an object whose `action` key picks what happens.
- The button, elbow, slider, select menu, data grid and astrometrics cards take actions; each card's page says where on the card they apply.

## Quick start

**A button that raises a red alert when tapped and clears it when held.** Try it here: the alert recolours this page.

```yaml live
type: custom:lcards-button
preset: lozenge
text:
  label:
    content: RED ALERT
    show: true
# tap: raise a red alert
tap_action:
  action: perform-action
  perform_action: lcards.red_alert
# hold: back to normal
hold_action:
  action: perform-action
  perform_action: lcards.clear_alert
```

## Action types

**The `action` key picks what happens: toggle the entity, run an action, open a dashboard, a page or a dialog, or nothing.**

- `toggle` picks its service as Home Assistant's own cards do: from `off`, `closed` or `locked` it turns the entity on, from any other state off.
- `none` is how to stop a card's default: a button toggles its entity on a tap until its `tap_action` says otherwise.

```yaml live
type: custom:lcards-button
entity: input_boolean.lcards_test_lights
preset: lozenge
text:
  name:
    show: true
tap_action:
  action: toggle
```

| `action` | What it does |
|----------|--------------|
| `toggle` | Toggle the entity. Locks unlock and lock, covers and valves open and close, buttons are pressed, scenes are turned on |
| `perform-action` | Run a Home Assistant action: name it in `perform_action` and give its data in `data` |
| `call-service` | The older name for `perform-action` |
| `more-info` | Open Home Assistant's more-info dialog for the entity |
| `navigate` | Go to another dashboard or view (`navigation_path`) |
| `url` | Open an address in a new browser tab (`url_path`) |
| `assist` | Open Home Assistant's Assist dialog |
| `fire-dom-event` | Fire Home Assistant's `ll-custom` event with the whole action, for integrations that listen for it such as [browser_mod](/configuration/browser-mod) or Local Conditional Card. Add whatever keys the integration reads (`browser_mod:`, `local_conditional_card:`) |
| `fly-to`, `set-clock`, `set-model-scale`, `point-card` | Move the camera, the scene date or the model size of an astrometrics card, or open a card on one of its points: see [Scene actions](/cards/astrometrics/points#scene-actions) and [Opening cards from other cards](/cards/astrometrics/points#opening-cards-from-other-cards) |
| `split-chart` | Split the chart card named in `card` into a small chart per series, join it back, or toggle (`split`): see [split](/cards/chart/linked#split) |
| `none` | Do nothing, in place of the card's default |

::: details More about toggle
- **Groups** toggle through Home Assistant's `homeassistant` domain (`homeassistant.turn_on`, `homeassistant.turn_off`).
- **An entity with no state yet** gets its domain's own `toggle` action (`light.toggle`).
:::

## Action keys

**The keys of an action object, besides `action`: which entity it acts on, what to run, and where to go.**

- `target` goes to Home Assistant as the action's target, separate from `data`, as Home Assistant's own cards send it.
- The older names `call-service`, `service` and `service_data` still work, and the [config checker](/getting-started/config-checker) suggests the current one. When an action sets both an old and a new name, the new one wins, as in Home Assistant.

```yaml live
type: custom:lcards-button
entity: input_boolean.lcards_test_doors
preset: lozenge
text:
  name:
    show: true
# tap: turn the doors on
tap_action:
  action: perform-action
  perform_action: input_boolean.turn_on
  target:
    entity_id: input_boolean.lcards_test_doors
# hold: turn them off
hold_action:
  action: perform-action
  perform_action: input_boolean.turn_off
  target:
    entity_id: input_boolean.lcards_test_doors
```

| Key | Type | Default | Description |
|---|---|---|---|
| `action` | string | required | What happens: see [Action types](#action-types) |
| `entity` | string | the card's entity | The entity `toggle` and `more-info` act on |
| `perform_action` | string | - | `perform-action`: the action to run, as `domain.action` (`light.turn_on`) |
| `service` | string | - | The older name for `perform_action` |
| `data` | object | - | `perform-action`: the action's data (`brightness_pct: 50`) |
| `service_data` | object | - | The older name for `data` |
| `target` | object | - | `perform-action`: what the action acts on |
| `target.entity_id` | string / list | - | Entity ids to act on |
| `target.device_id` | string / list | - | Device ids to act on |
| `target.area_id` | string / list | - | Area ids to act on |
| `browser_mod` | object | - | `fire-dom-event`: what browser_mod runs, in its own grammar (`service` and `data`): see [browser_mod](/configuration/browser-mod) |
| `navigation_path` | string | - | `navigate`: the dashboard path, starting with `/` (`/lovelace/bridge`). Required |
| `navigation_replace` | boolean | `false` | `navigate`: replace the current page in the browser history, so Back skips it |
| `url_path` | string | - | `url`: the address to open. Required |
| `pipeline_id` | string | `preferred` | `assist`: the Assist pipeline to use |
| `start_listening` | boolean | `true` | `assist`: start listening as soon as the dialog opens |
| `confirmation` | boolean / object | - | Ask before running: see [Confirmation](#confirmation) |
| [Scene action keys](/cards/astrometrics/points#scene-actions) | | | `card`, `view`, `point`, `duration`, `warp`, `date`, `rate` and `model_scale` for the astrometrics actions |
| `split` | string | `toggle` | `split-chart`: `split`, `join` or `toggle`; `card` names the chart by its `id` |

## Confirmation

**Ask before an action runs, as Home Assistant's own cards do: `confirmation: true`, or your own question and buttons.**

- `confirmation` works on every action type, including the astrometrics actions. The card's tap sound and animation still play straight away; only the action waits for the answer.
- With `confirmation: true` the dialog asks Home Assistant's own translated question naming the action ("Are you sure you want to run action 'Light: Turn on'?").
- Users listed in `exemptions` are not asked: the action runs straight away for them. A user's ID is in Settings > People > Users (with advanced mode on in your profile).

```yaml
type: custom:lcards-button
entity: input_boolean.lcards_test_doors
preset: lozenge
text:
  name:
    show: true
tap_action:
  action: toggle
  confirmation:
    title: Airlock
    text: Cycle the airlock doors?
    confirm_text: Cycle
    dismiss_text: Stay
    exemptions:
      - user: 0123456789abcdef0123456789abcdef
```

::: details More about confirmation
- **Cancel, Esc or a tap outside the dialog** runs nothing.
- **The phone vibrates** with Home Assistant's warning haptic when the dialog opens, in the companion apps.
- **`navigation_replace`** is the other Home Assistant action key LCARdS reads: on `navigate` it replaces the current page in the browser history, so Back goes past it.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `confirmation` | boolean / object | - | `true` asks Home Assistant's default question; an object sets the keys below |
| `confirmation.text` | string | Home Assistant's question | The question |
| `confirmation.title` | string | - | Dialog heading |
| `confirmation.confirm_text` | string | `OK` (translated) | Confirm button label |
| `confirmation.dismiss_text` | string | `Cancel` (translated) | Dismiss button label |
| `confirmation.exemptions` | list | - | Users who are not asked, each `user: <user id>` |

## Tap, hold and double-tap

**When each of the three actions runs.** A hold is a press of half a second; a double tap is two taps close together.

- A hold runs `hold_action` after 500 ms, and the tap that would follow when you let go is skipped. The segments of a d-pad button work the same way.
- When a card has a `double_tap_action`, a single tap waits 300 ms for a second tap before it runs `tap_action`. A card without one runs its tap at once.
- Each action can name its own `entity`, so one card can control several things.
- A `toggle` on an entity that is `unavailable` is not sent: the card plays the Card Action Denied sound and its [`on_denied`](animations/triggers.md#denied-actions) animations instead. The same goes for a `toggle` on an entity Home Assistant does not have, and for a `perform-action` whose action Home Assistant does not have (a misspelt name). Any other `perform-action` is sent, also to an unavailable entity: the call may be what wakes the device.
- In the Home Assistant Companion apps, with vibration on, the phone vibrates lightly when a `toggle` or `perform-action` runs, as with Home Assistant's own cards. An action that cannot run (a `toggle` with no entity) vibrates with the failure pattern; when Home Assistant refuses an action, it shows its own message and vibrates.

```yaml live
type: custom:lcards-button
entity: input_boolean.lcards_test_lights
preset: lozenge
text:
  name:
    show: true
# tap: the lights
tap_action:
  action: toggle
# double tap: the doors
double_tap_action:
  action: toggle
  entity: input_boolean.lcards_test_doors
```

| Key | Type | Default | Description |
|---|---|---|---|
| `tap_action` | object | `toggle` on a button, none on an elbow or slider | What a tap does. The select menu, data grid and astrometrics pages give their own defaults |
| `hold_action` | object | - | What a press held for 500 ms does |
| `double_tap_action` | object | - | What two taps within 300 ms do |

## Hold time, repeat and the double-tap window

**A hold action can take its own hold time and repeat while the press lasts; a double-tap action its own window.** Hold to repeat steps a volume, a temperature or a d-pad without tapping again and again.

- `repeat` runs the hold action again every so many milliseconds after the first hold, until the finger lifts or leaves the card. `repeat_limit` is the most times one press runs the hold action, the first hold included.
- A hold action with a `confirmation` never repeats: each repeat would ask again.
- The repeat's sound plays at most every 150 ms, so a fast repeat does not stack beeps.
- `window` is how long a single tap waits for a second one: a longer window makes double taps easier and single taps slower.
- These keys work on the button (and its segments), elbow, slider, select menu and data grid; astrometrics keeps its own timing.

```yaml live
type: custom:lcards-button
entity: input_number.lcards_test_value
preset: lozenge
text:
  name:
    content: VALUE +
    show: true
  state:
    show: true
# tap: one step
tap_action:
  action: perform-action
  perform_action: input_number.increment
  target:
    entity_id: input_number.lcards_test_value
# hold: one step after 400 ms, then four a second, at most 20
hold_action:
  action: perform-action
  perform_action: input_number.increment
  target:
    entity_id: input_number.lcards_test_value
  hold_time: 400
  repeat: 250
  repeat_limit: 20
```

| Key | Type | Default | Description |
|---|---|---|---|
| `hold_action.hold_time` | number | `500` | How long a press is held before the hold action runs, in ms (100 to 5000) |
| `hold_action.repeat` | number | - | Run the hold action again every this many ms while the press lasts (at least 100); no repeat when left out |
| `hold_action.repeat_limit` | integer | - | The most times one press runs the hold action, the first hold included; no limit when left out |
| `double_tap_action.window` | number | `300` | How long after a tap a second tap counts as a double tap, in ms (100 to 1000) |

## Hover and cursor

**The button and elbow cards change colour and can animate when the mouse pointer is over them, and show a hand cursor.** Two card-level keys (not keys of an action) turn that off or change the cursor.

- On a touchscreen a tap shows no hover colour: the colour is for a pointer that hovers.

### interactive

**`interactive: false` makes a button or elbow decorative: no hover colour, no hover animations and the arrow cursor.** Use it for a label or panel that should not look clickable.

- A button or elbow with no action, no animation a pointer starts (`on_tap`, `on_hover`, ...) and no entity a tap can toggle is decorative already (a title, a sweep, a filler, a sensor readout); set `interactive: true` to give it hover effects anyway.
- Tap, hold and double-tap actions still run on a card with `interactive: false`.
- The hover sound (`card_hover`, see [Card Sounds](/core/sounds)) does not play either.

```yaml live
type: custom:lcards-button
entity: input_boolean.lcards_test_lights
preset: lozenge
# decorative: no hand cursor or hover effects
interactive: false
text:
  name:
    show: true
# still runs on a tap
tap_action:
  action: toggle
```

| Key | Type | Default | Description |
|---|---|---|---|
| `interactive` | boolean | `true` with an action or a switchable entity, else `false` | `false`: no hover colour, hover animations or hover sound, and the arrow cursor. Actions still run |

### style.cursor

**The mouse cursor over a button or elbow, whatever `interactive` says.** Use it for hover effects with another cursor shape, or for the hand cursor on a decorative card.

```yaml live
type: custom:lcards-button
preset: lozenge
text:
  label:
    content: TARGET
    show: true
style:
  cursor: crosshair
```

| Key | Type | Default | Description |
|---|---|---|---|
| `style.cursor` | string | `pointer`, or `default` with `interactive: false` | Any CSS cursor: `pointer`, `default`, `none`, `not-allowed`, `crosshair`, `grab`, `zoom-in`, `help`, `wait`, `progress`, `move`, `copy`, `text` |
