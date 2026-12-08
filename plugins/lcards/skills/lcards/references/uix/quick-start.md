> **From the [UI eXtension (UIX) documentation](https://uix.lf.technology/quick-start)** by Darryn Capes-Davis (Lint-Free Technology), building on Thomas Lovén's card-mod (commit `95c40eb`, 2026-12-03).
> The prose is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the code examples under the [MIT License](https://github.com/Lint-Free-Technology/uix/blob/master/LICENSE.txt), Copyright (c) 2019 Thomas Lovén, Copyright (c) 2025 Darryn Capes-Davis.
> Changed for the LCARdS skill: converted from MkDocs to plain markdown (front matter, images, admonitions, tabs and attribute lists removed); links to pages not included point at the UIX site. Licence texts: [LICENSE.txt](LICENSE.txt), [docs-LICENSE.md](docs-LICENSE.md) and THIRD_PARTY_NOTICES.md at the top of the skill.

# Quick Start

**Card-mod users:**

If you are migrating from Card-mod check out the [FAQ](./faq.md) where most of your questions will be answered. If you need to ask anything further, use the [GitHub discussions](https://github.com/Lint-Free-Technology/uix/discussions).

## Download & install using Marketplace

Download and Install UI eXtension via the [Home Assistant Marketplace](https://www.home-assistant.io/integrations/marketplace/). You can do this easily in one step by clicking the button above and then clicking Install.

## Manual download & install

**Expand for manual installation instructions:**

Use your favorite method of accessing Home Assistant configuration files. Add `uix` folder to `custom_components`. Copy all files in [custom_components/uix](https://github.com/Lint-Free-Technology/uix/tree/master/custom_components/uix) to the `uix` folder. Restart Home Assistant.

Once the integration is downloaded and available in Home Assistant, you need to also manually add the UI eXtension service to Home Assistant. This is done in the `Devices & services` section of `Settings` page in Home Assistant. You can do this easily in a few steps by clicking the button above.

Once the UI eXtension service has been added, refresh the page to make the Frontend resource available.

## Your First UIX Styling

- Open your card in the Home Assistant GUI editor
- Click the `Show code editor` button at the bottom of the edit dialog
- Add the following to the bottom of yaml code:

```yaml
type: tile
entity: light.bed_light
uix:
  style: |
    ha-card {
      background: red;
    }
```

You should see the background of the card turn red as you type. You should also see a little brush icon popping up near the `Show visual editor` button. This indicates that this card has UIX code which will not be shown in the visual editor.

## Your first UIX Forge

Use the following YAML, adjusting for your entity, to forge a tile that will be hidden when `input_boolean.test_boolean` is `on`. Other `forge` and `element` options, while templates, do nothing more than set non-template values. This is to show that all element config and `hidden` and `grid_options` forge config may be templated (as well as `sparks`).

```yaml
type: custom:uix-forge
forge:
  mold: card
  show_error: false
  hidden: "{{ is_state('input_boolean.test_boolean', 'on') }}"
  grid_options:
    columns: "{{ 6 }}"
    rows: 1
element:
  type: tile
  icon: "{{ 'mdi:test-tube' }}"
  entity: "{{ 'sun.sun' }}"
  uix:
    style: |
      ha-card {
        background: red;
      }
```
