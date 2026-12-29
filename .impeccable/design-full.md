---
name: "lumigin — Atelier"
description: "A fitting-room look for personal color analysis: warm paper, ink type, one terracotta thread, serif headlines and tall color swatches, so the user's own colors are the only saturated thing on screen."
---

# Design

Read this before writing or changing any UI in `apps/web`. Tokens below are registered as the Tailwind theme in `apps/web/app/globals.css`; use the theme utilities, never raw hex or ad-hoc sizes.

## Overview

**lumigin** helps shoppers in Vietnam find their personal color season and use it to dress. The interface is a quiet atelier, not a lab: paper ground, white cards edged by hairlines, ink for the main action and for the result band, and terracotta for the single accent. Season colors appear as tall swatches and as a **drape strip** (a row of full-height color bars laid against a photo or a heading), never as small chips beside readouts.

Lineage: the Seoul Atelier exploration in the Stitch project (`7629671560756730989`) leads; the All That's Stylist site (`service.allthatsstylist.com`) supplies the tone of serif display, ink bands and hairlines. The earlier "Modern Archive" look (Space Grotesk, Space Mono, cobalt, lab labels) is retired.

Mode: Operate. Pages are tasks (choose a path, answer, confirm), so patterns stay familiar and motion stays functional.

## Colors

Restrained strategy: paper and ink do the work, terracotta carries one job per screen (hover on the main action, links, the slider bead, selection), and the season's own colors are the only saturated fields.

- **Primary (ink `#1F1B18`):** main buttons, selected chips and cards, focus rings.
- **Secondary (terracotta `#9E4F38`):** hover fill of the main button, text links, slider bead, close-call lines, caret and `accent-color`.
- **Tertiary (sage `#5E6F60`):** reserved for confirmation and calm states.
- **Inverse (`inverse-surface` `#1F1B18`):** the season band on the result page. In dark mode it steps up to `#2A241F` so it still reads as a band.
- **Status:** `success` and `error` for photo-quality checks and form feedback only.
- Hairlines (`outline-variant`) frame cards and rules; controls that must be found (inputs, chips, secondary buttons) use `outline`, which holds 3:1 against the paper.

```yaml
colors:
  light:
    primary: "#1F1B18"
    on-primary: "#FAF8F5"
    primary-container: "#3B342E"
    on-primary-container: "#EFE9DF"
    secondary: "#9E4F38"
    on-secondary: "#FFFFFF"
    secondary-container: "#F2DDD3"
    on-secondary-container: "#5E2A1B"
    tertiary: "#5E6F60"
    on-tertiary: "#FFFFFF"
    success: "#3F6B4D"
    on-success: "#FFFFFF"
    error: "#AE2B22"
    on-error: "#FFFFFF"
    error-container: "#FADCD6"
    on-error-container: "#6E1710"
    background: "#FAF8F5"
    on-background: "#1F1B18"
    surface: "#FAF8F5"
    surface-dim: "#E5DFD5"
    surface-bright: "#FAF8F5"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F5F2EC"
    surface-container: "#F2EFE9"
    surface-container-high: "#EBE6DD"
    surface-container-highest: "#E5DFD5"
    on-surface: "#1F1B18"
    surface-variant: "#EBE6DD"
    on-surface-variant: "#5F564E"
    outline: "#857B71"
    outline-variant: "#E5DFD5"
    inverse-surface: "#1F1B18"
    inverse-on-surface: "#F3EDE3"
    inverse-primary: "#E8A48C"
  dark:
    primary: "#EFE9DF"
    on-primary: "#1F1B18"
    primary-container: "#D9CFC0"
    on-primary-container: "#2A2420"
    secondary: "#E8A48C"
    on-secondary: "#3F1A0E"
    secondary-container: "#5E2A1B"
    on-secondary-container: "#F2DDD3"
    tertiary: "#A3B5A5"
    on-tertiary: "#1D2A20"
    success: "#8DBF9C"
    on-success: "#12301D"
    error: "#F2B8B0"
    on-error: "#55120C"
    error-container: "#6E1710"
    on-error-container: "#FADCD6"
    background: "#171310"
    on-background: "#EFE9DF"
    surface: "#171310"
    surface-dim: "#171310"
    surface-bright: "#3A332D"
    surface-container-lowest: "#110E0C"
    surface-container-low: "#1E1A16"
    surface-container: "#25201B"
    surface-container-high: "#2F2924"
    surface-container-highest: "#3A332D"
    on-surface: "#EFE9DF"
    surface-variant: "#2F2924"
    on-surface-variant: "#BDB2A5"
    outline: "#8F8477"
    outline-variant: "#3A332D"
    inverse-surface: "#2A241F"
    inverse-on-surface: "#F3EDE3"
    inverse-primary: "#E8A48C"
```

## Typography

**Noto Serif Display** (regular, with italic available) sets page titles and section headings; it carries Vietnamese diacritics and has the high-contrast, fashion-masthead voice the look needs, so it stays at 26px and up. **Be Vietnam Pro** sets everything else: body, item headings, buttons and labels. There is no monospace: hex codes, counts and percentages are Be Vietnam Pro with `tabular-nums`.

Labels and buttons are 12px, uppercase, tracked `0.14em`. Item headings (`display` size `sm`) are sans medium, not serif.

```yaml
typography:
  display-lg:
    fontFamily: "Noto Serif Display"
    fontSize: 60px
    fontWeight: 400
    lineHeight: 60px
    letterSpacing: -0.025em
  display-lg-mobile:
    fontFamily: "Noto Serif Display"
    fontSize: 44px
    fontWeight: 400
    lineHeight: 46px
    letterSpacing: -0.025em
  headline-lg:
    fontFamily: "Noto Serif Display"
    fontSize: 38px
    fontWeight: 400
    lineHeight: 42px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: "Noto Serif Display"
    fontSize: 30px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: "Noto Serif Display"
    fontSize: 26px
    fontWeight: 400
    lineHeight: 31px
    letterSpacing: -0.015em
  title-md:
    fontFamily: "Be Vietnam Pro"
    fontSize: 17px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Be Vietnam Pro"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Be Vietnam Pro"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Be Vietnam Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.14em
  label-sm:
    fontFamily: "Be Vietnam Pro"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.02em
```

## Layout & Spacing

A full-width header with a hairline underneath sits above a centered column (`max-w-5xl`, `20px` page margin, `32px` from `md:`). Task pages (quiz, selfie, settings) stay in a `max-w-md` column; the result page uses `max-w-2xl`; the start screen is a two-column spread from `md:` (text and actions left, portrait right) and a single column below it. Spacing runs on a 4px/8px rhythm.

On a phone the result page's ink band starts flush under the header and runs edge to edge; from `md:` it becomes a rounded block inside the column.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 56px
  page-margin: 20px
```

## Elevation & Depth

Flat. Hierarchy comes from hairlines, white cards on paper, and one ink band; there are no shadows or blur. The only overlap is the drape strip laid on the bottom edge of the start portrait.

## Shapes

Corners are 2px (`rounded-base`) on buttons, cards, chips, inputs, swatches and photos. `9999px` is kept for the slider bead and the reveal's check mark only.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 2px
  md: 4px
  lg: 6px
  full: 9999px
```

## Motion & Micro-interaction

State changes (hover, press, chip selection) take `150ms` ease-out on color and border only; the interactive card's arrow slides `4px`. Nothing animates on page load. All motion respects `prefers-reduced-motion`.

The one documented exception is the Season reveal: after the user taps "Looks right", three gauges settle on the confirmed profile's values, then an outlined Season badge and palette appear over seasonal weather (about 3 seconds, once per confirmation, never on page load). A Skip control ends it at once; under `prefers-reduced-motion` the final result shows instantly and no weather draws.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Imagery

One photograph ships: `apps/web/public/art/atelier-portrait.webp`, the start screen's portrait, with the sample drape strip on it. It is decorative (empty `alt`). Stitch generated the original portrait in project 7629671560756730989. See `apps/web/public/art/PROVENANCE.md`. The sample strip is an example palette, never the visitor's own; the result page draws the visitor's real palette in the same strip.

## Voice & Content Strategy

- **Tone of voice:** Warm, plain and specific, like a colorist explaining why a shade works. No hype words ("unlock", "elevate", "reimagine").
- **Capitalisation:** Sentence case in copy; labels and buttons are uppercased by CSS (the text in the DOM stays sentence case).
- **Season names:** Stay in English, with the Vietnamese name beside them.
- **Terminology:** Season, Palette, Avoid List, Breakdown, Active Profile, as in `GLOSSARY.md`.
- **Action labels:** Direct verb-object phrases ("Use a selfie", "Looks right").
- **Numbers & units:** Apply `tabular-nums` to counts, hex codes and prices in whole đồng (`499.000 ₫`).

## Components

Canonical styled primitives live in `apps/web/components/ui/`. Build screens from them; add a variant there instead of restyling a primitive inline.

- **Button**: `primary` (ink, terracotta on hover), `with-icon`, `secondary` (outline), `icon`. All are 48px tall, 12px uppercase tracked.
- **Card**: `elevated` (white, hairline), `action` (full-width button card), `interactive` (outlined link row; its arrow slides on hover), `interactive-2` (toggle card; selected gets an ink frame).
- **Chip**: `action`, `input` (radio or checkbox; selected fills ink), `with-icon`. Rectangular, 2px corners.
- **Tabs**: `horizontal`, `with-icon`. The active tab is a white tile with a hairline ring.
- **Typography**: `display` (`lg`, `md` serif; `sm` sans), `body`, `label` (`numeric` for tabular figures).
- **DrapeStrip** (`apps/web/components/DrapeStrip.tsx`): a row of full-height color bars, decorative.
