import itertools

import pytest

from celestigin.profile import (
    TIE_MARGIN,
    ColorSample,
    Contrast,
    Depth,
    Jewelry,
    NeedsSeasonChoice,
    Profile,
    ProfileState,
    QuizAnswers,
    Rgb,
    Season,
    SelfieInput,
    Sun,
    Vein,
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
    ("blue_purple", "gold", "tans", "medium", "high"): (
        Season.BRIGHT_WINTER,
        Season.BRIGHT_SPRING,
    ),
    ("blue_purple", "gold", "burns_then_tans", "light", "low"): (
        Season.LIGHT_SUMMER,
        Season.SOFT_SUMMER,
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


def test_the_quiz_is_tuned_so_ties_are_rare_and_every_season_gets_a_share() -> None:
    # All 243 answer sets: at most 10% are a tie, and no Season is starved of clear results.
    clear = dict.fromkeys(Season, 0)
    ties = 0
    for combo in itertools.product(*(list(e) for e in (Vein, Jewelry, Sun, Depth, Contrast))):
        answers = _answers(*(member.value for member in combo))
        result = effective_profile(ProfileState(quiz_answers=answers))
        if isinstance(result, NeedsSeasonChoice):
            ties += 1
        else:
            clear[result.season] += 1

    assert ties <= 24
    assert min(clear.values()) >= 8


def test_a_color_sample_goes_through_the_same_tie_detection_and_pick_precedence() -> None:
    from tests.profile.test_color_sample import TIE_SAMPLE, TIE_SEASONS

    skin, hair, eyes = (Rgb(**dict(zip("rgb", c, strict=True))) for c in TIE_SAMPLE)
    selfie = SelfieInput(sample=ColorSample(skin=skin, hair=hair, eyes=eyes))

    tie = effective_profile(ProfileState(selfie=selfie))
    picked = effective_profile(ProfileState(selfie=selfie, picked_season=TIE_SEASONS[1]))

    assert isinstance(tie, NeedsSeasonChoice)
    assert set(tie.candidates) == set(TIE_SEASONS)
    assert isinstance(picked, Profile)
    assert picked.season == TIE_SEASONS[1]
    assert picked.axes == tie.axes


def test_a_state_needs_exactly_one_input() -> None:
    with pytest.raises(ValueError, match="either quiz_answers or selfie"):
        ProfileState()
