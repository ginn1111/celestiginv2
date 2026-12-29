---
name: lumigin Portrait Studio
description: Development-only quiz prototype based on Stitch project 7629671560756730989.
colors:
  primary: "#052b56"
  secondary: "#924c0b"
  background: "#fbf9f4"
  on-surface: "#1b1c19"
  on-primary: "#ffffff"
  surface-container-low: "#f5f3ee"
  outline-variant: "#c4c6d0"
typography:
  display:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "32px"
    fontWeight: 500
    lineHeight: "36px"
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Instrument Sans, Be Vietnam Pro, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  code:
    fontFamily: "Space Mono, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
rounded:
  base: "2px"
spacing:
  gutter-sm: "8px"
  gutter-md: "16px"
  gutter-lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.base}"
    padding: "8px 24px"
  button-secondary:
    textColor: "{colors.on-surface}"
    rounded: "{rounded.base}"
    padding: "8px 24px"
  paging-arrow:
    textColor: "{colors.primary}"
    size: "44px"
  readout:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-surface}"
    padding: "8px 12px"
  answer-selected:
    backgroundColor: "{colors.surface-container-low}"
    textColor: "{colors.primary}"
    rounded: "{rounded.base}"
    padding: "7px 12px 7px 7px"
  answer-selected-wide:
    padding: "9px 12px 9px 9px"
  result-palette:
    backgroundColor: "{colors.surface-container-low}"
    textColor: "{colors.on-surface}"
---

# Design System: lumigin Portrait Studio

## Overview

**Creative North Star: "Portrait Studio"**

The same studio portrait stays in view as shoppers browse seasonal colors. A vertical strip of swatches touches the edge of the photograph.

Each question pairs two photographs for comparison. The jewelry question repeats the same portrait above silver and gold bands. The result gives each color a name and a place in a balanced grid.

**Key Characteristics:**

- Warm paper and fine rules
- A fixed portrait beside changing swatches
- Compact monospaced counts and color codes

## Colors

### Primary

Cobalt Studio marks headings, progress bars, selected answers and forward actions. The centered season heading uses the primary color directly on the page.

### Secondary

Warm Amber marks counters, hex values and the hover state of primary actions.

### Neutral

Bone paper carries carbon text on the opening screen. Questions, tied choices and results use the surface-container-low token (#f5f3ee in light mode and #1b1c19 in dark mode). Dark mode uses charcoal paper with light ink, pale blue actions and peach metadata.

**The Portrait Rule.** Keep the portrait and crop identical across both metal samples. Change only the band below the face.

## Typography

Space Grotesk sets balanced headings and season names (22/28px). The opening heading spans up to 16ch. Mobile questions use 26/30px. At 768px the main heading grows to 44/48px and questions to 36/40px. Instrument Sans carries the copy with Be Vietnam Pro as fallback. Space Mono sets color codes and counts.

## Layout

A 62px header sits above one column with 16px gaps. The photograph and swatches reach both edges below 500px. From 500px the stack centers within 500px. At 768px the heading and action sit on the left and the portrait browser spans both rows on the right (0.85fr / 1.15fr with a 6% gap).

Questions stay centered within 540px with 12px gaps. At 768px each comparison sits to the left of the question and answers in two equal columns within 960px, with a 32px gap.

## Elevation & Depth

Flat surfaces use 1px rules. The color readout sits on opaque paper 12px from the photograph’s lower left edges. Inset rings distinguish selected colors from the photograph.

## Shapes

Square swatches stack without gaps. Shared buttons and cards have subtly rounded edges. A 16px circular indicator marks each answer.

## Components

- **Portrait browser.** The photograph fills 81.5% of a 390:403 frame with a crop centered at 50% 38%. The remaining width holds equal-height swatches. See [portrait provenance](../../../public/art/PROVENANCE.md) for the prototype asset and its launch restriction.
- **Swatches.** Hover, keyboard focus and selection show a white outline over a cobalt inset ring. Selecting a swatch reveals its name and hex value. Selecting it again or changing seasons clears the readout.
- **Season picker.** A 70px row centers the season and index between square arrows. A native selector covers the name and a primary outline shows keyboard focus.
- **Actions.** The full-width start button centers its label within a minimum height of 54px. Back uses a transparent outline. Next stays at half opacity until the shopper answers.
- **Answers.** Each row pairs a 56 × 48px color sample or 48 × 42px metallic sample with a label. Hover and selection tint the surface. Selection fills the dot and adds a primary ring.
- **Comparison photos.** Steps 1, 3, 4 and 5 use [generated pairs](../../../public/art/quiz/PROVENANCE.md) for veins, sun response, natural coloring and contrast. Crop the 378 × 504px images at 50% 42% with a 2px gap. Height follows 23svh within 136–210px, switching to a 3:5 crop at 768px. Center 14/20px captions below each image.
- **Jewelry comparison.** A 2px gap separates the portraits. Silver and gold gradients run at 120 degrees across 36px bands and repeat in the answers.
- **Results.** Tied seasons show a strip per choice. A single result centers the palette within 720px and the actions within 400px. Nine colors form three rows of three. Ten use 4/3/3, eleven use 4/4/3 and twelve use 4/4/4. From 650px, ten and twelve colors form two equal rows. Labels use 14/18px type.
- **Result motion.** The heading rises 8px over 440ms. Starting after 100ms, each labeled sample rises over 320ms while its color opens from the top over 420ms. Stagger samples by 40ms.

## Do's and Don'ts

### Do:

- **Do** keep the 2px keyboard focus outline visible on controls.

### Don't:

- **Don't** animate swatch changes or result reveals when reduced motion is requested.
