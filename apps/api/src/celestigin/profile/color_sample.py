"""The Selfie Check's Color Sample, scored onto the same axes as the Quiz.

The phone finds the face and averages the skin (and, when found, hair and eyes) into sRGB colors;
only those colors reach here (ADR 0001). Each color goes through CIELAB (CIE D50-adapted by
coloraide) and the weighted result becomes ``AxisPositions``, so ``suggest_season`` and the Season
Breakdown treat a selfie and a Quiz alike. Constants below are tuned by hand; overrides are the
signal for retuning.
"""

from coloraide import Color
from pydantic import BaseModel, ConfigDict, Field

from celestigin.profile.axes import AxisPositions

# Feature weights for value and chroma. Without hair or eyes the remaining weights renormalize,
# so a skin-only sample is scored on the skin alone.
_WEIGHTS = {"skin": 0.5, "hair": 0.3, "eyes": 0.2}

# Undertone is the skin's CIELCh hue angle: golden skin sits at a higher angle than pink skin.
_UNDERTONE_CENTER_HUE = 57.0
_UNDERTONE_HALF_RANGE = 14.0
# Value is the weighted CIELAB lightness: higher L* is lighter, which is the slider's left end.
_VALUE_CENTER_L = 55.0
_VALUE_HALF_RANGE = 25.0
# Chroma is the weighted CIELCh chroma: vivid colors are the slider's right end.
_CHROMA_CENTER = 20.0
_CHROMA_HALF_RANGE = 12.0


class Rgb(BaseModel):
    """An sRGB color, 0-255 per channel."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    r: int = Field(ge=0, le=255)
    g: int = Field(ge=0, le=255)
    b: int = Field(ge=0, le=255)

    def lch(self) -> tuple[float, float, float]:
        """CIELCh lightness, chroma and hue (degrees)."""
        lch = Color("srgb", [self.r / 255, self.g / 255, self.b / 255]).convert("lch")
        lightness, chroma, hue = lch.coords(nans=False)
        return lightness, chroma, hue


class ColorSample(BaseModel):
    """What leaves the phone: skin, and hair and eyes when the face finder found them."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    skin: Rgb
    hair: Rgb | None = None
    eyes: Rgb | None = None


def _clamp(x: float) -> float:
    return max(-1.0, min(1.0, x))


def score_color_sample(sample: ColorSample) -> AxisPositions:
    """Deterministic: the same Color Sample always gives the same positions."""
    features = {"skin": sample.skin, "hair": sample.hair, "eyes": sample.eyes}
    present = {name: color.lch() for name, color in features.items() if color is not None}
    total = sum(_WEIGHTS[name] for name in present)
    lightness = sum(_WEIGHTS[n] * lch[0] for n, lch in present.items()) / total
    chroma = sum(_WEIGHTS[n] * lch[1] for n, lch in present.items()) / total
    skin_hue = present["skin"][2]
    return AxisPositions(
        undertone=_clamp((skin_hue - _UNDERTONE_CENTER_HUE) / _UNDERTONE_HALF_RANGE),
        value=_clamp((_VALUE_CENTER_L - lightness) / _VALUE_HALF_RANGE),
        chroma=_clamp((chroma - _CHROMA_CENTER) / _CHROMA_HALF_RANGE),
    )
