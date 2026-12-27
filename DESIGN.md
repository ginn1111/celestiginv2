---
name: "lumigin — Modern Archive"
description: "Korean-inspired minimalist personal color analysis and fashion discovery design system built on warm bone paper, grid-ruled structure, and calibrated color science."
---

# Design

Read this before writing or changing any UI in `apps/web`. Tokens below are registered as the Tailwind theme in `apps/web/app/globals.css`; use the theme utilities, never raw hex or ad-hoc sizes.

## Overview

**lumigin** is a gender-neutral, mobile-first personal color analysis and fashion discovery platform for Gen Z and young professionals across Southeast Asia. Inspired by Korean editorial lookbooks and technical color laboratories, the interface pairs warm off-white gallery surfaces with crisp 1px structural hairlines, generous negative space, and calibrated seasonal color palettes that take center stage.

The visual style blends **Minimalism** (generous whitespace, restrained ink hierarchy, large fashion photography) with **Modern Technical Editorial** (modular grid cells, tabular monospace color codes, and ΔE compatibility metrics).

## Colors

The palette anchors on warm bone-paper surfaces (`#FBF9F4` and `#F5F3EE`) with carbon-ink typography (`#1B1C19`) so seasonal garment swatches and fashion photography read accurately without color cast. **Cobalt Studio** (`#052B56` / `#23426E`) serves as the primary interactive accent, while **Warm Amber** (`#924C0B`) highlights compatibility scores and seasonal metadata.

- **Primary:** Cobalt Studio for primary CTAs, active analysis states, and high-emphasis actions.
- **Secondary:** Warm Amber for compatibility tags, ΔE distance callouts, and seasonal indices.
- **Surfaces:** Warm off-white tiers (`surface` → `surface-container-low` → `surface-container`) that step subtly without heavy shadows.
- **Status:** Semantic success (`#2D6A4F`) and error (`#BA1A1A`) are reserved strictly for photo quality validation and form feedback.

```yaml
colors:
  success: "#2D6A4F"
  on-success: "#FFFFFF"
  light:
    primary: "#052B56"
    on-primary: "#FFFFFF"
    primary-container: "#23426E"
    on-primary-container: "#92AFE2"
    secondary: "#924C0B"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFA35E"
    on-secondary-container: "#743900"
    tertiary: "#3F2600"
    on-tertiary: "#FFFFFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FBF9F4"
    on-background: "#1B1C19"
    surface: "#FBF9F4"
    surface-dim: "#DCDAD5"
    surface-bright: "#FBF9F4"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F5F3EE"
    surface-container: "#F0EEE9"
    surface-container-high: "#EAE8E3"
    surface-container-highest: "#E4E2DD"
    on-surface: "#1B1C19"
    surface-variant: "#E0E2EC"
    on-surface-variant: "#43474F"
    outline: "#747780"
    outline-variant: "#C4C6D0"
  dark:
    primary: "#AAC8FC"
    on-primary: "#0D305B"
    primary-container: "#23426E"
    on-primary-container: "#92AFE2"
    secondary: "#FFB784"
    on-secondary: "#4F2500"
    secondary-container: "#864300"
    on-secondary-container: "#FFBB8C"
    tertiary: "#F2BD79"
    on-tertiary: "#462A00"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#131411"
    on-background: "#E4E2DD"
    surface: "#131411"
    surface-dim: "#131411"
    surface-bright: "#393936"
    surface-container-lowest: "#0E0E0C"
    surface-container-low: "#1B1C19"
    surface-container: "#1F201D"
    surface-container-high: "#2A2A27"
    surface-container-highest: "#353532"
    on-surface: "#E4E2DD"
    surface-variant: "#43474F"
    on-surface-variant: "#C4C6D0"
    outline: "#8D919A"
    outline-variant: "#43474F"
```

## Typography

**lumigin** pairs **Space Grotesk** for architectural editorial headlines with **Instrument Sans** for clean, legible body copy and **Space Mono** for seasonal codes, hex coordinates, and compatibility percentages. Mobile screens use `-mobile` display and headline tokens (`<= 32px`).

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 44px
    fontWeight: 500
    lineHeight: 48px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 500
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 36px
    fontWeight: 500
    lineHeight: 40px
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 26px
    fontWeight: 500
    lineHeight: 30px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 22px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: -0.01em
  title-md:
    fontFamily: "Space Grotesk"
    fontSize: 18px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: -0.005em
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.08em
  label-sm:
    fontFamily: "Space Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.04em
  mono-xs:
    fontFamily: "Space Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 14px
    letterSpacing: 0.04em
```

## Layout & Spacing

The layout uses a **Mobile-First Fluid Grid** (`max-w-md` centered on larger viewports for single-column flows, expanding to a 12-column editorial grid at `md:` and `lg:` breakpoints up to `1200px`). A strict `4px` / `8px` spatial rhythm governs all internal padding and grid gutters.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy relies on **structural 1px hairlines** (`outline-variant`) and subtle **tonal surface steps** (`surface` → `surface-container-low` → `surface-container-lowest`) rather than drop shadows or glassmorphism. Cards and grid cells sit flush with crisp borders so garment colors and skin tones are never muddied by heavy shadows.

## Shapes

**lumigin** uses crisp architectural geometry: `0px` to `4px` radii on grid cells, image frames, swatch tiles, and primary action buttons, reserving `9999px` pills strictly for compact filter chips and status indicators.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 4px
  md: 6px
  lg: 8px
  full: 9999px
```

## Motion & Micro-interaction

Motion is calibrated and restrained: interactive swatch selections and button states respond within `100ms`, while seasonal palette transitions and drawer sheets settle smoothly over `220ms`. Only `transform`, `opacity`, and color properties animate, respecting `prefers-reduced-motion`.

The one documented exception to the `220ms` cap is the Season reveal: after the user taps "Looks right", three gauges settle on the confirmed profile’s values, then an outlined Season badge and palette appear over seasonal weather (about 3 seconds of motion, once per confirmation, never on page load). A Skip control ends it at once; under `prefers-reduced-motion` the final result shows instantly and no weather draws.

```yaml
motion:
  state-change:
    duration: 100ms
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

## Voice & Content Strategy

- **Tone of voice:** Editorial, objective, and encouraging—like a Seoul personal colorist explaining why a shade works. Avoid hype buzzwords ("unlock", "elevate", "reimagine").
- **Capitalisation:** Sentence case for body copy and product titles; uppercase tracked labels (`label-lg`, `label-sm`) for seasonal codes and index headers.
- **Terminology:** Always use **Seasonal Palette**, **Undertone**, **Compatibility Score**, and **Drape** consistently across all screens.
- **Action labels:** Use direct verb-object phrases ("Run AI Selfie Analysis", "Save to Wardrobe", "Compare Swatch").
- **Numbers & units:** Always apply `tabular-nums` to match percentages (`96% Match`), prices (`499.000 ₫`), and ΔE color metrics.

## Components

Canonical styled primitives live in `apps/web/components/ui/`. Build screens from them; add a variant there instead of restyling a primitive inline.

- **Button**: `primary`, `icon`, `with-icon`, `secondary` (outline; for secondary actions and links beside a primary one)
- **Card**: `elevated`, `action`, `interactive`, `interactive-2`
- **Chip**: `action`, `input`, `with-icon`
- **Tabs**: `horizontal`, `with-icon`
- **Typography**: `display`, `body`, `label`
