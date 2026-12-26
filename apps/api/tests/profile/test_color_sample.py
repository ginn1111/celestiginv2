import pytest

from celestigin.profile import (
    TIE_MARGIN,
    ColorSample,
    NeedsSeasonChoice,
    Season,
    SeasonSuggestion,
    rank_seasons,
    score_color_sample,
    suggest_season,
)

Rgb3 = tuple[int, int, int]


def _sample(skin: Rgb3, hair: Rgb3 | None = None, eyes: Rgb3 | None = None) -> ColorSample:
    def rgb(c: Rgb3 | None) -> dict[str, int] | None:
        return None if c is None else dict(zip("rgb", c, strict=True))

    return ColorSample.model_validate({"skin": rgb(skin), "hair": rgb(hair), "eyes": rgb(eyes)})


# One Color Sample (skin, hair, eyes as sRGB) per Season. Synthetic colors, derived from each
# Season's centroid in CIELCh, not taken from any photo.
SAMPLES: dict[Season, tuple[tuple[int, int, int], tuple[int, int, int], tuple[int, int, int]]] = {
    Season.LIGHT_SPRING: ((255, 229, 205), (177, 144, 120), (177, 144, 120)),
    Season.TRUE_SPRING: ((218, 185, 152), (134, 107, 84), (134, 107, 84)),
    Season.BRIGHT_SPRING: ((224, 174, 129), (140, 96, 64), (140, 96, 64)),
    Season.LIGHT_SUMMER: ((255, 228, 216), (176, 144, 132), (176, 144, 132)),
    Season.TRUE_SUMMER: ((225, 181, 165), (138, 105, 95), (138, 105, 95)),
    Season.SOFT_SUMMER: ((180, 160, 151), (97, 86, 82), (97, 86, 82)),
    Season.SOFT_AUTUMN: ((177, 161, 148), (96, 86, 80), (96, 86, 80)),
    Season.TRUE_AUTUMN: ((174, 146, 117), (94, 72, 53), (94, 72, 53)),
    Season.DEEP_AUTUMN: ((136, 107, 79), (59, 38, 21), (59, 38, 21)),
    Season.DEEP_WINTER: ((145, 102, 83), (66, 34, 23), (66, 34, 23)),
    Season.TRUE_WINTER: ((186, 140, 122), (102, 67, 57), (102, 67, 57)),
    Season.BRIGHT_WINTER: ((212, 149, 119), (126, 74, 55), (126, 74, 55)),
}

# Skin only: the face finder did not find hair or eyes.
SKIN_ONLY: dict[Season, tuple[int, int, int]] = {
    Season.LIGHT_SPRING: (219, 185, 154),
    Season.DEEP_WINTER: (104, 67, 51),
    Season.SOFT_AUTUMN: (135, 123, 113),
}

# Two Seasons' centroids averaged: the runner-up is as near as the winner.
TIE_SAMPLE = ((176, 153, 133), (95, 79, 67), (95, 79, 67))
TIE_SEASONS = (Season.SOFT_AUTUMN, Season.TRUE_AUTUMN)


def test_samples_cover_all_twelve_seasons() -> None:
    assert set(SAMPLES) == set(Season)


@pytest.mark.parametrize(("season", "colors"), SAMPLES.items(), ids=lambda v: str(v))
def test_one_expected_season_per_color_sample(
    season: Season, colors: tuple[tuple[int, int, int], ...]
) -> None:
    axes = score_color_sample(_sample(*colors))

    result = suggest_season(axes)

    assert isinstance(result, SeasonSuggestion)
    assert result.season == season


@pytest.mark.parametrize(("season", "skin"), SKIN_ONLY.items(), ids=lambda v: str(v))
def test_a_skin_only_sample_is_scored(season: Season, skin: tuple[int, int, int]) -> None:
    result = suggest_season(score_color_sample(_sample(skin)))

    assert isinstance(result, SeasonSuggestion)
    assert result.season == season


def test_hair_and_eyes_change_the_scored_value() -> None:
    skin = SAMPLES[Season.TRUE_AUTUMN][0]
    dark = score_color_sample(_sample(skin, (20, 14, 10), (20, 14, 10)))
    light = score_color_sample(_sample(skin, (200, 170, 120), (170, 200, 220)))

    assert dark.value > score_color_sample(_sample(skin)).value > light.value


def test_a_sample_between_two_seasons_asks_the_user_to_choose() -> None:
    axes = score_color_sample(_sample(*TIE_SAMPLE))

    result = suggest_season(axes)

    assert isinstance(result, NeedsSeasonChoice)
    assert set(result.candidates) == set(TIE_SEASONS)
    first, second = rank_seasons(axes)[:2]
    assert {first, second} == set(TIE_SEASONS)
    assert TIE_MARGIN > 0


def test_positions_are_clamped_to_the_slider() -> None:
    axes = score_color_sample(_sample((0, 0, 0), (0, 0, 0), (0, 0, 0)))

    assert axes.value == 1.0
    assert -1.0 <= axes.undertone <= 1.0
    assert axes.chroma == -1.0


def test_scoring_is_deterministic() -> None:
    sample = _sample(*SAMPLES[Season.TRUE_SPRING])

    assert score_color_sample(sample) == score_color_sample(sample)
