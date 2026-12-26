# Personal Color Design

Date: 2026-12-27
Status: approved in brainstorming. Replaces the Venus sign and `astronomy-engine` decisions in `2026-12-23-tech-stack-design.md`. The photo non-goal and the quiz-first flow are superseded by `docs/adr/0001-selfie-analyzed-on-device.md`.

## Intent

Curation keys on the user's **personal color season** instead of their Venus sign. A season gives a concrete signal the user can check against their skin and wardrobe. A birth-date sign does not. Personal color analysis is also familiar to the Vietnamese market.

## Goals

- A quiz on the first visit gives one of 12 seasons. A user who already knows their season can pick it directly.
- Each season has a palette (colors to wear) and an avoid list. Catalog scoring ranks products by how close their colors are to the palette.
- Stylists are tagged with the seasons they dress well. Celes recommends stylists by season.
- The override rule stays: the user can change their season, and recommendations never replace what the user chose.

## Non-goals

- Photo-based skin analysis. It is unreliable under phone lighting and would bring face photos into scope.
- Renaming the product. The Celestigin and Celes names stay.

## Seasons

There are 12 seasons, one per undertone and dominant trait:

| Family | Seasons |
|---|---|
| Spring (warm, light to bright) | Light Spring, True Spring, Bright Spring |
| Summer (cool, light to soft) | Light Summer, True Summer, Soft Summer |
| Autumn (warm, soft to deep) | Soft Autumn, True Autumn, Deep Autumn |
| Winter (cool, deep to bright) | Deep Winter, True Winter, Bright Winter |

## Quiz

The Selfie Check, which runs on the device, is the main way to find a season (see `docs/adr/0001-selfie-analyzed-on-device.md`). The quiz is the alternative for users who don't want to use a photo. It has 4–5 questions: vein color, gold or silver jewelry, how the skin reacts to sun, and hair and eye contrast. Answers score three axes: undertone (warm or cool), value (light or deep) and chroma (bright or soft). The season is the undertone plus the strongest axis. Scoring is deterministic and runs on the backend.

When the top two seasons score within a tie margin, the result is `NeedsSeasonChoice` with both candidates, and the user picks one. This replaces cusp handling.

## Approaches

| Approach | Trade-off | Decision |
|---|---|---|
| Quiz plus a manual pick | Cheap, private, works offline from the LLM. Quiz accuracy is limited. | **Chosen** |
| Photo analysis by `ENRICH_MODEL` | Feels magical. Lighting makes it unreliable, and it stores face photos. | Rejected |
| Manual pick only | Simplest. Most users don't know their season. | Rejected; kept as the override |

## Module changes

- `profile`: `effective_profile(state) -> Profile | NeedsSeasonChoice`. It hides quiz scoring, tie detection, override precedence and the merge with the palette and style table. There is no ephemeris, timezone or birth-date input.
- `constraints`: the sign filter becomes an avoid-color filter that drops products whose dominant color is on the season's avoid list.
- `catalog`: palette scoring compares product colors with season swatches.
- `sync.enrich`: vision tagging extracts a product's dominant colors as sRGB hex.
- `stylists`: each stylist carries a list of seasons.
- Dependency: `astronomy-engine` is dropped. It was never installed.

## Left to the builder (my calls, open to change)

- Palette data lives in one versioned table in code, with about 12–16 swatches per season plus an avoid list.
- Colors are compared with CIEDE2000 in CIELAB through a maintained color library such as `coloraide`. Do not compare raw RGB hex or hand-roll the ΔE math.
- The tie margin and the question weights are set with tests that pin one expected season per answer set.
