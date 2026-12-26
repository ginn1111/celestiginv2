"""Which hair and eye colors of a Color Sample look unnatural, so scoring skips them.

Dyed hair and colored lenses would pull Value and Chroma off the person's own coloring. A hair or
eye color is skipped when the face finder did not find it, when it is very vivid, or when its hue
lies outside what people are born with. The user can overrule a skip ("It's natural, use it"), which
re-scores with that feature included. Thresholds are the builder's, in CIELCh (D50), pinned by
tests/test_selfie_http.py; dark natural-looking dye slips through and Overrides cover that.
"""

from collections.abc import Callable
from typing import Literal

from pydantic import BaseModel, ConfigDict

from celestigin.profile.color_sample import ColorSample, Rgb

Feature = Literal["hair", "eyes"]
FEATURES: tuple[Feature, ...] = ("hair", "eyes")
SkipReason = Literal["missing", "vivid", "outside_natural"]

# Hair: ginger tops out near chroma 63; anything above is dye. Below a chroma of 12 (black, gray,
# white) hue means nothing; above it natural hair is red to yellow, hue 20-100.
HAIR_MAX_CHROMA = 65.0
HAIR_MIN_TINT_CHROMA = 12.0
HAIR_HUE_RANGE = (20.0, 100.0)
# Eyes: brown, hazel, amber, green, blue and gray; violet, pink and red are lenses (or dye in the
# photo). Blue irises sit at hue ~265, so only hue from 295 round to 20 with some chroma is skipped.
EYES_MAX_CHROMA = 55.0
EYES_MIN_TINT_CHROMA = 20.0
EYES_UNNATURAL_HUE = (295.0, 20.0)  # from, to (wraps through 0)


class SelfieInput(BaseModel):
    """A Color Sample with the hair or eyes the user says are natural although they look dyed:
    everything a selfie Suggestion is scored from."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    sample: ColorSample
    include: tuple[Feature, ...] = ()


class Skipped(BaseModel):
    model_config = ConfigDict(frozen=True)

    feature: Feature
    reason: SkipReason


def _hair_reason(color: Rgb) -> SkipReason | None:
    _, chroma, hue = color.lch()
    if chroma > HAIR_MAX_CHROMA:
        return "vivid"
    low, high = HAIR_HUE_RANGE
    if chroma > HAIR_MIN_TINT_CHROMA and not low <= hue <= high:
        return "outside_natural"
    return None


def _eyes_reason(color: Rgb) -> SkipReason | None:
    _, chroma, hue = color.lch()
    if chroma > EYES_MAX_CHROMA:
        return "vivid"
    start, end = EYES_UNNATURAL_HUE
    if chroma > EYES_MIN_TINT_CHROMA and (hue >= start or hue < end):
        return "outside_natural"
    return None


def skipped_features(sample: ColorSample, include: tuple[Feature, ...] = ()) -> list[Skipped]:
    """The hair and eyes that scoring leaves out, hair first. A feature in ``include`` is used even
    when unnatural; a missing one is always skipped."""
    skipped: list[Skipped] = []
    checks: tuple[tuple[Feature, Rgb | None, Callable[[Rgb], SkipReason | None]], ...] = (
        ("hair", sample.hair, _hair_reason),
        ("eyes", sample.eyes, _eyes_reason),
    )
    for feature, color, check in checks:
        if color is None:
            skipped.append(Skipped(feature=feature, reason="missing"))
            continue
        reason = check(color)
        if reason is not None and feature not in include:
            skipped.append(Skipped(feature=feature, reason=reason))
    return skipped


def usable_sample(sample: ColorSample, include: tuple[Feature, ...] = ()) -> ColorSample:
    """``sample`` without the skipped hair and eyes; scoring works from skin alone."""
    dropped = {s.feature for s in skipped_features(sample, include)}
    return ColorSample(
        skin=sample.skin,
        hair=None if "hair" in dropped else sample.hair,
        eyes=None if "eyes" in dropped else sample.eyes,
    )
