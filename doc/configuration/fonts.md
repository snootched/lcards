---
description: "Fonts in LCARdS: the fonts included and their licences, using a font in a card (font_family), and bringing your own copy of a font LCARdS doesn't include (/config/www/lcards/fonts/)."
---

# Fonts

**LCARdS includes the fonts below, and every font name you can pick works in your YAML.** Antonio is the default LCARS font. A card uses another one through `font_family`.

- LCARdS only includes fonts whose licence it can confirm from the original author: the SIL Open Font License, or the author's own terms in the font file.
- Fonts marked **(BYOF)** in the card editors are "bring your own font": not included, but their names still work. Until you add your own copy they show in Antonio.
- Fonts load when a card asks for them, from LCARdS itself, so they work without internet.

---

## Using a Font

**Set `font_family` on a text field, or in `text.default` for the whole card, to a font's key.** The key is in the tables below; the font picker in the card editors lists them all.

- A key works like any CSS font family, so a stack such as `"lcards_michroma, Antonio"` falls back in order.
- The other text keys (size, weight, case, spacing) are on [Fonts, Colour and Backgrounds](../core/text-fields-style#fonts).

```yaml live
type: custom:lcards-button
preset: lozenge
text:
  default:
    color: var(--lcars-black)
  title:
    content: Shuttle bay
    position: top-left
    font_family: lcards_michroma
    font_size: 16
  sub:
    content: Doors sealed
    position: bottom-left
    font_family: lcards_borg
    font_size: 16
grid_options:
  rows: 2
```

## Included Fonts

**These fonts ship with LCARdS, with their licences.** The licence texts and the notices copied from the font files are in `custom_components/lcards/fonts/LICENSES/`, and the [Credits](../credits) page lists them too.

- The alien scripts draw their symbols on the ordinary letters: type `ABC` and you see three symbols.
- The two Ferengi fonts are one script, written left or right; pick the one that reads the way you want.

| Font | Key | Group | Author | Licence |
|---|---|---|---|---|
| Antonio | `Antonio` | Core | The Antonio Project Authors | SIL Open Font License 1.1 |
| Michroma | `lcards_michroma` | Standard | The Michroma Project Authors | SIL Open Font License 1.1 |
| Trek Arrow Caps | `lcards_trekarrowcaps` | Standard | Neale Davidson (Pixel Sagas) | SIL Open Font License 1.1 |
| Bajoran Ancient | `lcards_bajoran_ancient` | Alien | "Tommy of Escondido" | Charityware (notice in the font) |
| Bajoran Ideogram | `lcards_bajoran_ideogram` | Alien | "Tommy of Escondido" | Charityware (notice in the font) |
| Binar | `lcards_binar` | Alien | "Tommy of Escondido" | Charityware (notice in the font) |
| Borg | `lcards_borg` | Alien | "Tommy of Escondido" | Charityware (notice in the font) |
| Cardassian | `lcards_cardassian` | Alien | "Tommy of Escondido" | Charityware (notice in the font) |
| Dominion | `lcards_dominion` | Alien | "Tommy of Escondido" | Charityware (notice in the font) |
| Ferengi (Left) | `lcards_ferengi_left` | Alien | not named in the file | Charityware (notice in the font) |
| Ferengi (Right) | `lcards_ferengi_right` | Alien | not named in the file | Charityware (notice in the font) |
| Tellarite | `lcards_tellarite` | Alien | Neale Davidson (Pixel Sagas) | SIL Open Font License 1.1 |
| Trill | `lcards_trill` | Alien | "Tommy of Escondido" | Charityware (notice in the font) |
| Vulcan | `lcards_vulcan` | Alien | "Tommy of Escondido" | Charityware (notice in the font) |

## Bring Your Own Fonts

**For the fonts LCARdS doesn't include, put your own copy in `/config/www/lcards/fonts/`, named after the font's key.** LCARdS then uses it everywhere that key is set, and shows Antonio until it's there.

- Name the file after the key and keep its extension: `lcards_handel_gothic.otf`. WOFF2, OTF and TTF files work.
- Refresh the browser after adding a file (Ctrl+Shift+R on a computer). On a wall tablet, reload the dashboard or clear the app's cache.
- LCARdS creates the folder when it starts, and updates never touch it. You can see what's in it under **Media > LCARdS > My fonts**.
- Copy files in with the File editor or Studio Code Server add-on, or a Samba share, the same way as [your own 3D models](../cards/astrometrics/models#the-my-models-folder).
- Only use a copy you're licensed to use.

| Font | Key | Shows until you add it |
|---|---|---|
| Changeling | `lcards_changeling` | Antonio |
| Context Ultra Condensed | `lcards_context_ultra_condensed` | Antonio |
| Crillee | `lcards_crillee` | Antonio |
| Eurostile | `lcards_eurostile` | Antonio |
| Eurostile Oblique | `lcards_eurostile_oblique` | Antonio |
| Fabrini | `lcards_fabrini` | Antonio |
| Federation | `lcards_federation` | Antonio |
| Galaxy | `lcards_galaxy` | Antonio |
| Handel Gothic | `lcards_handel_gothic` | Antonio |
| Jeffries | `lcards_jeffries` | Antonio |
| Klingon | `lcards_klingon` | Antonio |
| Microgramma | `lcards_microgramma` | Antonio |
| Microgramma Regular | `lcards_microgramma_regular` | Antonio |
| Millennium Extended Bold | `lcards_millenium_extended_bold` | Antonio |
| Romulan | `lcards_romulan` | Antonio |
| Sonic | `lcards_sonic` | Antonio |
| Square 721 | `lcards_sqaure_721` | Antonio |
| Stellar | `lcards_stellar` | Antonio |
| Swiss 911 | `lcards_swiss_911` | Antonio |
| Tholian | `lcards_tholian` | Antonio |
| Tungsten | `lcards_tungsten` | Antonio |

::: details More about bring your own fonts
- **Bold:** until your copy is there, `font_weight: bold` gives Antonio Bold.
- **Size:** your copy shows at its own size. Some symbol fonts draw small; raise `font_size` or `font_size_percent` on those cards.
- **Several files:** LCARdS tries `.woff2`, then `.otf`, then `.ttf`, and uses the first one it finds.
- **Adding a font to LCARdS:** a font can be included when its author publishes a licence that allows sharing it, such as the SIL Open Font License. Open an issue with a link to the author's own download page.
:::
