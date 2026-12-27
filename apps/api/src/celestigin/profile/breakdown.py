"""The Season Breakdown: how a Suggestion was reached, for a beginner to check.

Built from stored axis positions and the Suggestion input, so the same data always gives the same
Breakdown and a saved profile shows it again later.
"""

from typing import Any

from pydantic import BaseModel, ConfigDict

from celestigin.profile.axes import AxisName, AxisPositions, neighbor_across
from celestigin.profile.history import GoldSilver
from celestigin.profile.quiz import AnswerEffect, QuizAnswers, score_quiz
from celestigin.profile.season_table import Bilingual, Season, season_entry

# A slider is a close call when its position is within this distance of the midline (0), the
# cool/warm, light/deep or soft/bright cut-off. Strictly below: a position of exactly 0.15 is not
# close. Pinned by tests/profile/test_breakdown.py.
CLOSE_CALL = 0.15

AXES: tuple[AxisName, ...] = ("undertone", "value", "chroma")


class NeighborSeason(BaseModel):
    model_config = ConfigDict(frozen=True)

    season: Season
    name_en: str
    name_vi: str


class SliderBreakdown(BaseModel):
    model_config = ConfigDict(frozen=True)

    axis: AxisName
    # -1..1; -1 is the left end (cool, light, soft), 1 the right end (warm, deep, bright).
    position: float
    # One plain sentence for the end of the slider the position is nearest to.
    reading: Bilingual
    close_call: bool
    # Only for a close call: the neighboring Season to try.
    neighbor: NeighborSeason | None
    # Quiz answers that moved this slider; empty for a selfie Suggestion.
    effects: tuple[AnswerEffect, ...]


def disagrees(undertone: float, gold_silver: GoldSilver | None) -> bool:
    """Whether the answer contradicts the detected Undertone (below 0 is cool, from 0 warm)."""
    return (gold_silver == "gold" and undertone < 0) or (gold_silver == "silver" and undertone >= 0)


def build_sliders(
    axes: AxisPositions,
    season: Season,
    suggestion_input: dict[str, Any],
    gold_silver: GoldSilver | None = None,
) -> list[SliderBreakdown]:
    """The three sliders for a Suggestion of ``season`` made from ``suggestion_input``.

    A gold-or-silver answer that disagrees with the detected Undertone (gold is warm, silver is
    cool) makes the Undertone slider a close call, so its neighbor Season is suggested."""
    readings = season_entry(season).readings
    effects: dict[AxisName, tuple[AnswerEffect, ...]] = {}
    if suggestion_input.get("kind") == "quiz":
        effects = score_quiz(QuizAnswers(**suggestion_input["answers"])).effects
    sliders: list[SliderBreakdown] = []
    for axis in AXES:
        position: float = getattr(axes, axis)
        reading = getattr(readings, axis)
        close = abs(position) < CLOSE_CALL or (
            axis == "undertone" and disagrees(position, gold_silver)
        )
        neighbor = season_entry(neighbor_across(axes, axis, season)) if close else None
        sliders.append(
            SliderBreakdown(
                axis=axis,
                position=position,
                reading=reading.low if position < 0 else reading.high,
                close_call=close,
                neighbor=None
                if neighbor is None
                else NeighborSeason(
                    season=neighbor.season, name_en=neighbor.name_en, name_vi=neighbor.name_vi
                ),
                effects=effects.get(axis, ()),
            )
        )
    return sliders
