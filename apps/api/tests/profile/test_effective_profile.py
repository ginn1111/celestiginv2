import pytest

from celestigin.profile import (
    TIE_MARGIN,
    NeedsSeasonChoice,
    Profile,
    ProfileState,
    QuizAnswers,
    Season,
    effective_profile,
    score_quiz,
)


def _answers(vein: str, jewelry: str, sun: str, depth: str, contrast: str) -> QuizAnswers:
    return QuizAnswers.model_validate(
        {"vein": vein, "jewelry": jewelry, "sun": sun, "depth": depth, "contrast": contrast}
    )


# One pinned answer set per Season (vein, jewelry, sun, depth, contrast).
PINNED: dict[Season, tuple[str, str, str, str, str]] = {
    Season.LIGHT_SPRING: ("green", "gold", "burns", "light", "medium"),
    Season.TRUE_SPRING: ("green", "gold", "tans", "light", "medium"),
    Season.BRIGHT_SPRING: ("green", "gold", "burns", "medium", "high"),
    Season.LIGHT_SUMMER: ("blue_purple", "both", "burns", "light", "medium"),
    Season.TRUE_SUMMER: ("blue_purple", "silver", "burns", "medium", "medium"),
    Season.SOFT_SUMMER: ("blue_purple", "silver", "tans", "medium", "low"),
    Season.SOFT_AUTUMN: ("green", "both", "burns_then_tans", "medium", "low"),
    Season.TRUE_AUTUMN: ("green", "gold", "tans", "medium", "medium"),
    Season.DEEP_AUTUMN: ("green", "both", "tans", "dark", "medium"),
    Season.DEEP_WINTER: ("blue_purple", "silver", "tans", "dark", "medium"),
    Season.TRUE_WINTER: ("blue_purple", "silver", "burns", "dark", "medium"),
    Season.BRIGHT_WINTER: ("blue_purple", "both", "burns_then_tans", "medium", "high"),
}

# Answer sets whose top two Seasons are within the tie margin.
TIES: dict[tuple[str, str, str, str, str], tuple[Season, Season]] = {
    ("blue_purple", "silver", "burns", "light", "high"): (
        Season.BRIGHT_WINTER,
        Season.LIGHT_SUMMER,
    ),
    ("mixed", "both", "burns_then_tans", "medium", "medium"): (
        Season.TRUE_SPRING,
        Season.TRUE_SUMMER,
    ),
}


def test_pinned_answer_sets_cover_all_twelve_seasons() -> None:
    assert set(PINNED) == set(Season)


@pytest.mark.parametrize(("season", "answers"), PINNED.items(), ids=lambda v: str(v))
def test_one_expected_season_per_answer_set(season: Season, answers: tuple[str, ...]) -> None:
    result = effective_profile(ProfileState(quiz_answers=_answers(*answers)))

    assert isinstance(result, Profile)
    assert result.season == season


@pytest.mark.parametrize(("answers", "candidates"), TIES.items(), ids=lambda v: str(v))
def test_a_tie_within_the_margin_names_both_candidates(
    answers: tuple[str, ...], candidates: tuple[Season, Season]
) -> None:
    result = effective_profile(ProfileState(quiz_answers=_answers(*answers)))

    assert isinstance(result, NeedsSeasonChoice)
    assert result.candidates == candidates


def test_a_pick_overrides_the_quiz_result() -> None:
    answers = _answers(*PINNED[Season.SOFT_AUTUMN])

    result = effective_profile(ProfileState(quiz_answers=answers, picked_season=Season.DEEP_WINTER))

    assert isinstance(result, Profile)
    assert result.season == Season.DEEP_WINTER
    # The sliders still show where the answers put the person.
    assert result.axes == score_quiz(answers).axes


def test_scoring_is_deterministic() -> None:
    answers = _answers(*PINNED[Season.TRUE_WINTER])

    assert score_quiz(answers) == score_quiz(answers)


def test_axis_positions_follow_the_answers() -> None:
    warm_light_soft = score_quiz(_answers("green", "gold", "tans", "light", "low"))
    cool_deep_bright = score_quiz(_answers("blue_purple", "silver", "burns", "dark", "high"))

    assert warm_light_soft.axes.undertone > 0 > cool_deep_bright.axes.undertone
    assert warm_light_soft.axes.chroma < 0 < cool_deep_bright.axes.chroma
    # Sun reaction pulls Value too: tans -> deeper, burns -> lighter, against hair/eye depth.
    assert warm_light_soft.axes.value == pytest.approx((2 * -1 + 1) / 3)
    assert cool_deep_bright.axes.value == pytest.approx((2 * 1 + -1) / 3)


def test_effects_list_the_answers_that_moved_each_axis() -> None:
    score = score_quiz(_answers("green", "both", "burns_then_tans", "dark", "medium"))

    assert [(e.question, e.answer) for e in score.effects["undertone"]] == [("vein", "green")]
    assert [(e.question, e.answer) for e in score.effects["value"]] == [("depth", "dark")]
    assert score.effects["chroma"] == ()


def test_tie_margin_is_a_distance_gap_not_a_score_gap() -> None:
    assert 0 < TIE_MARGIN < 0.5
