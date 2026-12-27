"""Axis positions and the Season Suggestion they lead to.

Every input (Quiz answers now, a Color Sample later) is first reduced to ``AxisPositions``. This
module maps positions to a Season: the nearest Season centroid wins, and when the runner-up is
within ``TIE_MARGIN`` of it the Suggestion names both so the user taps one.
"""

import math
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from celestigin.profile.season_table import Season

AxisName = Literal["undertone", "value", "chroma"]

# A Suggestion is "close" when the second Season is this much farther (in axis units) than the
# first. Pinned by tests/profile/test_axes.py.
TIE_MARGIN = 0.1


class AxisPositions(BaseModel):
    """Where a person sits on each axis, -1..1.

    ``-1`` is the left end of the slider (cool, light, soft) and ``1`` the right end (warm, deep,
    bright), matching ``SliderReadings`` in the Season table.
    """

    model_config = ConfigDict(frozen=True)

    undertone: float = Field(ge=-1, le=1)
    value: float = Field(ge=-1, le=1)
    chroma: float = Field(ge=-1, le=1)


# Where each Season sits: (undertone, value, chroma). Spring and Autumn are warm, Summer and
# Winter cool; inside a family the Season is named for its strongest trait (light, deep, soft,
# bright) or "true" when none stands out.
_CENTROIDS: dict[Season, AxisPositions] = {
    Season.LIGHT_SPRING: AxisPositions(undertone=0.60, value=-0.90, chroma=0.20),
    Season.TRUE_SPRING: AxisPositions(undertone=0.80, value=-0.42, chroma=0.10),
    Season.BRIGHT_SPRING: AxisPositions(undertone=0.50, value=-0.47, chroma=1.00),
    Season.LIGHT_SUMMER: AxisPositions(undertone=-0.71, value=-0.93, chroma=-0.51),
    Season.TRUE_SUMMER: AxisPositions(undertone=-0.79, value=-0.29, chroma=-0.10),
    Season.SOFT_SUMMER: AxisPositions(undertone=-0.50, value=0.10, chroma=-1.00),
    Season.SOFT_AUTUMN: AxisPositions(undertone=0.61, value=0.06, chroma=-1.00),
    Season.TRUE_AUTUMN: AxisPositions(undertone=0.79, value=0.14, chroma=-0.10),
    Season.DEEP_AUTUMN: AxisPositions(undertone=0.84, value=0.88, chroma=0.01),
    Season.DEEP_WINTER: AxisPositions(undertone=-0.60, value=0.90, chroma=0.28),
    Season.TRUE_WINTER: AxisPositions(undertone=-0.80, value=0.43, chroma=0.10),
    Season.BRIGHT_WINTER: AxisPositions(undertone=-0.50, value=0.04, chroma=1.00),
}


class SeasonSuggestion(BaseModel):
    """One clear Season."""

    model_config = ConfigDict(frozen=True)

    season: Season
    axes: AxisPositions


class NeedsSeasonChoice(BaseModel):
    """The top two Seasons are within ``TIE_MARGIN``; the user picks one. ``candidates`` is
    ordered nearest first."""

    model_config = ConfigDict(frozen=True)

    candidates: tuple[Season, Season]
    axes: AxisPositions


def _distance(a: AxisPositions, b: AxisPositions) -> float:
    return math.dist((a.undertone, a.value, a.chroma), (b.undertone, b.value, b.chroma))


def rank_seasons(axes: AxisPositions) -> list[Season]:
    """All 12 Seasons, nearest first. Ties on distance break in Season table order."""
    return sorted(_CENTROIDS, key=lambda s: _distance(axes, _CENTROIDS[s]))


def suggest_season(axes: AxisPositions) -> SeasonSuggestion | NeedsSeasonChoice:
    """Deterministic: the same positions always give the same Suggestion."""
    first, second = rank_seasons(axes)[:2]
    if _distance(axes, _CENTROIDS[second]) - _distance(axes, _CENTROIDS[first]) < TIE_MARGIN:
        return NeedsSeasonChoice(candidates=(first, second), axes=axes)
    return SeasonSuggestion(season=first, axes=axes)


def neighbor_across(axes: AxisPositions, axis: AxisName, season: Season) -> Season:
    """The Season to try when ``axes`` sits near the cut-off on ``axis``: the nearest Season whose
    centroid is on the other side of that axis's midline (0) from ``season``'s."""
    side = getattr(_CENTROIDS[season], axis) >= 0
    for candidate in rank_seasons(axes):
        if (getattr(_CENTROIDS[candidate], axis) >= 0) != side:
            return candidate
    raise AssertionError("every axis has Seasons on both sides")  # pragma: no cover
