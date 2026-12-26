from typing import Any

import pytest

from celestigin.profile import (
    CLOSE_CALL,
    AxisPositions,
    Season,
    build_sliders,
    neighbor_across,
    season_entry,
)

LIGHT_SEASONS = {
    Season.LIGHT_SPRING,
    Season.TRUE_SPRING,
    Season.BRIGHT_SPRING,
    Season.LIGHT_SUMMER,
    Season.TRUE_SUMMER,
}

QUIZ_INPUT: dict[str, Any] = {
    "kind": "quiz",
    "answers": {
        "vein": "green",
        "jewelry": "both",
        "sun": "burns_then_tans",
        "depth": "medium",
        "contrast": "low",
    },
}


def _axes(undertone: float = 0.8, value: float = 0.5, chroma: float = 0.5) -> AxisPositions:
    return AxisPositions(undertone=undertone, value=value, chroma=chroma)


def test_close_call_threshold_is_pinned() -> None:
    assert CLOSE_CALL == 0.15


@pytest.mark.parametrize(
    ("position", "close"),
    [(0.0, True), (0.149, True), (-0.149, True), (0.15, False), (-0.15, False), (0.9, False)],
)
def test_a_slider_is_a_close_call_only_within_the_threshold_of_the_midline(
    position: float, close: bool
) -> None:
    sliders = build_sliders(_axes(chroma=position), Season.TRUE_AUTUMN, QUIZ_INPUT)

    chroma = next(s for s in sliders if s.axis == "chroma")
    assert chroma.close_call is close
    assert (chroma.neighbor is not None) is close


def test_only_the_close_slider_names_a_neighbor_on_the_other_side() -> None:
    axes = _axes(undertone=0.8, value=0.05, chroma=-0.6)

    sliders = {s.axis: s for s in build_sliders(axes, Season.SOFT_AUTUMN, QUIZ_INPUT)}

    assert sliders["undertone"].neighbor is None
    assert sliders["chroma"].neighbor is None
    neighbor = sliders["value"].neighbor
    assert neighbor is not None
    assert neighbor.season != Season.SOFT_AUTUMN
    # Soft Autumn is on the deep side of Value (0.1); the neighbor is on the light side.
    assert neighbor.season in LIGHT_SEASONS


def test_neighbor_across_is_deterministic_and_never_the_season_itself() -> None:
    axes = _axes(undertone=0.02)

    first = neighbor_across(axes, "undertone", Season.TRUE_SPRING)

    assert first == neighbor_across(axes, "undertone", Season.TRUE_SPRING)
    assert first != Season.TRUE_SPRING


def test_the_reading_is_the_end_the_slider_is_nearest_to() -> None:
    readings = season_entry(Season.SOFT_AUTUMN).readings
    sliders = {
        s.axis: s for s in build_sliders(_axes(undertone=-0.4, value=0.4), Season.SOFT_AUTUMN, {})
    }

    assert sliders["undertone"].reading == readings.undertone.low
    assert sliders["value"].reading == readings.value.high


def test_quiz_answers_that_moved_each_slider_are_listed() -> None:
    sliders = {s.axis: s for s in build_sliders(_axes(), Season.SOFT_AUTUMN, QUIZ_INPUT)}

    assert [(e.question, e.answer) for e in sliders["undertone"].effects] == [("vein", "green")]
    assert sliders["value"].effects == ()
    assert [(e.question, e.answer) for e in sliders["chroma"].effects] == [("contrast", "low")]


def test_a_selfie_suggestion_lists_no_answers() -> None:
    selfie: dict[str, Any] = {"kind": "selfie", "sample": {}}

    sliders = build_sliders(_axes(), Season.SOFT_AUTUMN, selfie)

    assert all(s.effects == () for s in sliders)
