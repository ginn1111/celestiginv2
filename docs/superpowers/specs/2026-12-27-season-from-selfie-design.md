# Season from a Selfie: Design

Date: 2026-12-27
Status: builder-checked; open questions answered by the product owner.
Builds on: `docs/plans/2026-12-27-personal-color-design.md` (Seasons, Quiz, scoring axes), `docs/adr/0001-selfie-analyzed-on-device.md`, `docs/adr/0002-vietnamese-default-english-season-names.md`. Terms follow `GLOSSARY.md`.

## Intent

Celestigin's goal is to recommend clothes from online shops that suit a user's personal color Season. This project is the first step: the user learns their Season without typing anything, can see how it was worked out and check it against their own skin, and keeps it as a Season Profile. The product collection and Celes come in later projects and rely on there being exactly one Active Profile.

Users are beginners: they don't know what Undertone, Value or Chroma mean. The first market is Vietnam, and most traffic is expected to come from TikTok's in-app browser on phones.

## Goals

- **Selfie Check first.** The user takes or uploads a selfie. The browser finds the face, takes a Color Sample (skin, hair, eyes) and checks photo quality. Only the Color Sample goes to the API, never the photo.
- **Quiz as an equal alternative.** The first screen offers both: "Use a selfie" and "Answer 5 questions instead". The Quiz is not hidden behind failures.
- **Deterministic scoring on the API.** A Color Sample or a set of Quiz answers maps to positions on Undertone, Value and Chroma, and from there to a Season Suggestion. The same input always gives the same Season. If the top two Seasons are within a tie margin, the Suggestion names both and the user taps one.
- **Season Breakdown.** Every Suggestion is shown with how it was reached (sketch below):
  - Right after a selfie: the photo with three sample dots (cheek, hair, eye). It is held in browser memory only and never saved.
  - The three Color Sample swatches.
  - Three sliders (Undertone cool↔warm, Value light↔deep, Chroma soft↔bright), each with a one-line plain-language reading.
  - A "?" visual on each slider explaining what it means, drawn by us.
  - A personal comparison for Undertone built from the user's own skin swatch: skin on gold vs skin on silver, "which looks clearer?" If the user's answer disagrees with what we detected, the close-call line suggests the neighboring Season.
  - A close-call line, shown only when a slider is near a cut-off, naming the neighboring Season to try.
  - After the Quiz: the same sliders, listing the answers that moved each one instead of swatches.
- **Season Profiles.** A user holds several Season Profiles, all describing the same person:
  - At most one per Season.
  - Each has an optional nickname.
  - Exactly one is the Active Profile whenever any exist.
- **Result page actions:** [Looks right] · [Change season ▾] · [Retake selfie] · [Take the quiz instead] · a profile switcher · nickname edit · delete · palette and Avoid List for the Active Profile · a "Shop your colors" button. The button is a placeholder until the collection project.
- **Consent before the first Selfie Check.** One line: "We only save 3 color dots from your photo, never the photo itself", with [Agree and continue]. Agreement is stored once per user, and the Quiz needs none. Settings gets **Delete all my data**, which wipes every profile and the Suggestion history for the user. (Decree 13/2023 status of skin color is unclear; this is the safe side. Have a lawyer check before launch.)
- **Dyed hair, covered hair and colored lenses.** When hair or eye color looks unnatural (very vivid, far from natural ranges, or not found), that sample is skipped and the Breakdown says so: "We skipped your hair because it looks dyed. [It's natural, use it]". Tapping that re-scores with the sample included. The Color Sample sent to the API may therefore lack hair or eyes, and scoring must work from skin alone. The "looks unnatural" thresholds are the builder's, pinned with tests. Dark natural-looking dye will slip through; Overrides cover that.
- **Vietnamese by default, English switch.** Season names stay in English, with the Vietnamese name in brackets in Vietnamese ("Soft Autumn (Thu Dịu)").

```
Soft Autumn (Thu Dịu)
┌───────────────────────────────────────────────┐
│ [photo with 3 dots: cheek · hair · eye]       │  ← only right after a selfie
│  ● da  ● tóc  ● mắt                           │
├───────────────────────────────────────────────┤
│ Tông da   lạnh ─────────●── ấm     [?]        │
│   [your skin on gold] [your skin on silver]   │
│ Độ sáng   sáng ────●──────── đậm   [?]        │
│ Độ rực    dịu ──●─────────── rực   [?]        │
├───────────────────────────────────────────────┤
│ Close call: Độ rực near "rực" → try True Autumn│
│ [Looks right] [Change season ▾] [Retake]      │
└───────────────────────────────────────────────┘
```

## Season Profile rules

These were decided with the product owner:

| Event | Effect |
|---|---|
| A selfie or Quiz gives a single Season the user has no profile for | A new profile is saved at once and becomes Active. There is no Save button. |
| A selfie or Quiz gives a Season the user already has | That profile becomes Active. Its stored Color Sample and Breakdown are replaced by the newest; its nickname stays. |
| The Suggestion names two Seasons | Nothing is saved until the user taps one; the tapped Season then follows the rows above. |
| Override: the user changes the Active Profile's Season to one they have no profile for | The Active Profile's Season changes. Its original Suggestion is kept and shown as "the selfie suggested X". |
| Override to a Season the user already has | Switches to that existing profile. The profile being edited stays unchanged. Nothing merges. |
| Switcher tap | That profile becomes Active. |
| Delete a profile that isn't active | It is removed. |
| Delete the Active Profile | The most recently used remaining profile becomes Active. |
| Delete the last profile | The user is back at the start screen. |

Each profile stores:

- its Season
- its nickname, if any
- how it was found: selfie, Quiz or Override
- the original Season Suggestion, with its Color Sample or Quiz answers and its slider positions
- created and last-used times

Storing both the Suggestion and the kept Season is the accuracy signal: the override rate can be read from the data later. No dashboard is built now.

**Suggestion history (my call).** Each profile shows only its latest Suggestion. Separately, every Season Suggestion is also appended to a per-user history that is never rewritten. A history entry records:
- the Suggestion and its Breakdown inputs (Color Sample or Quiz answers)
- which Season the user ended up keeping
- whether they tapped [Looks right]
- their gold-or-silver answer
- for a two-Season Suggestion, which candidate they tapped

A retake that lands on an overridden profile therefore loses nothing:
- The profile keeps its Season.
- Its "how it was found" stays Override.
- The earlier Suggestion stays in the history.

**Feedback actions (my calls):**
- **[Looks right]** records a confirmation in the history and closes the Breakdown.
- **The gold-or-silver answer** is recorded. It never changes the Season by itself; it only drives the close-call line.
- **Tapping one of two tied Seasons** counts as part of the Suggestion, not an Override. The history records which candidate the user tapped.

## Palette data

- One versioned table in code: each Season's Palette and Avoid List, its English name, its Vietnamese name, and the plain-language slider text.
- **Sourced by cross-checking 2–3 public sources.** A color goes in only when most of the sources agree on it. Each Season entry lists its sources (URL plus access date) so a Vietnamese color analyst can review it later without rework. Candidate sources found so far: [color-analysis.app](https://color-analysis.app/blog/12-season-color-analysis-chart-comparison), [colour-sense.com](https://colour-sense.com/en/guides/12-season-color-analysis), [colorislab.com](https://colorislab.com/blog/color-analysis-guide). The axis definitions follow the Munsell system's hue, value and chroma ([munsell.com](http://munsell.com/about-munsell-color/how-color-notation-works/how-to-read-color-chart)).
- **Vietnamese Season names** are cross-checked the same way.
- **No images are copied from the internet.** We take facts and color values, cite them, and draw every visual ourselves.

## Non-goals

- **Accuracy testing before launch.** There is no labeled photo set and no analyst sign-off in this project. The Breakdown lets users check the result themselves, and Overrides are the feedback.
- **Uploading or storing photos,** or sending them to any LLM.
- **Restore links, sign-in or syncing profiles across browsers.** If cookies are cleared or the user moves to another browser (including TikTok's in-app browser vs Safari), profiles are lost and the user redoes the selfie.
- **Profiles for other people.** A nickname can say "Mom", but there is no person concept.
- **The product collection, Celes and stylists.**

## Anti-goals

These would make this project a failure even if it works:

- **A confident wrong Season with no way to see why.** Every Suggestion must show its Breakdown.
- **A user losing a Season they chose.** A retake never overwrites an Override; it can only add or activate a profile.
- **A face image leaving the device,** including in logs, error reports or analytics.
- **Jargon with no picture.** Every axis term shown to the user has a visual explanation.

## Constraints

- Stack and layout follow `ARCHITECTURE.md` and `RULES.md`:
  - The web side does no domain logic. Season scoring, tie detection and profile rules live in the API's `profile` module.
  - Colors are compared in CIELAB with CIEDE2000 through a maintained library (`coloraide`).
- **Browser face finding** must run in the browser and use the phone's camera or gallery. MediaPipe Face Landmarker for web is my call (open to change). The rest of this point is also my call:
  - **Budget:** under 5 MB total model download, fetched only after the user taps "Use a selfie". A result within 3 s of choosing a photo on a mid-range Android phone (Samsung Galaxy A-series class) over 4G. If MediaPipe misses this budget, the builder swaps in a lighter face detector.
  - **No camera:** if the in-app browser blocks the live camera, uploading from the gallery is enough.
  - **Model won't load:** if the model can't load (no WASM or WebGL), the user is sent straight to the Quiz with a one-line reason. There is no "open in your browser" prompt, because profiles don't carry across browsers.
- **The Workers free plan allows 10 ms CPU per request.** Face finding runs client-side, so it costs nothing there. The model files are static assets.
- **The Color Sample** is a few sRGB values. It cannot reconstruct a face.
- **Anonymous identity** comes from the existing session cookie plan. Everything is keyed on `user_id`.
- **Tests:** pytest pins one expected Season per Color Sample or Quiz answer set, plus the tie-margin cases and every row of the profile rules table. Playwright covers the selfie flow with a fixture image, the Quiz flow, Override, switching and deleting.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| Analyze the selfie in the browser; send only the Color Sample; score on the API with fixed rules | Private, deterministic, testable, no AI cost. Accuracy depends on our own tuning. | **Chosen** |
| Upload the photo to an AI vision model | Quickest to build and copes better with messy photos. Faces leave the device, results vary between runs, and the reasoning can't be checked. | Rejected |
| Hybrid: browser first, AI when unsure | Better on hard photos, but some photos still upload and there are two systems to maintain. | Rejected |

## Left to the builder (my calls, open to change)

- **Photo quality checks** (too dark, color cast, likely beauty filter, no face, several faces) and their thresholds. A rejected photo shows a "retake near a window, no filter" tip.
- **Exact sample regions** (which landmarks count as cheek, hair, iris) and how samples are averaged.
- **Mapping a Color Sample to slider positions,** the cut-offs, and the tie margin. Start from published reference values, and pin them with tests.
- **The Quiz's questions and weights,** in Vietnamese and English.
- **The drawings** for the "?" visuals: two ends of each slider, six images.
- **API endpoint shapes** and the generated client (`pnpm gen:api`).
