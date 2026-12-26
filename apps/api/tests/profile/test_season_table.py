from itertools import product

import pytest
from coloraide import Color

from celestigin.profile import SEASON_TABLE, Season, season_entry

# Two colors closer than this read as the same color to the eye (CIEDE2000, JND is about 2.3).
SAME_COLOR_DELTA_E = 8.0


def delta_e(a: str, b: str) -> float:
    return Color(a).delta_e(Color(b), method="2000")


def test_every_season_is_keyed_by_its_snake_case_id() -> None:
    assert len(Season) == 12
    assert {s.value for s in SEASON_TABLE} == {
        "light_spring",
        "true_spring",
        "bright_spring",
        "light_summer",
        "true_summer",
        "soft_summer",
        "soft_autumn",
        "true_autumn",
        "deep_autumn",
        "deep_winter",
        "true_winter",
        "bright_winter",
    }
    assert season_entry("soft_autumn") is SEASON_TABLE[Season.SOFT_AUTUMN]
    with pytest.raises(ValueError, match="not_a_season"):
        season_entry("not_a_season")


@pytest.mark.parametrize("season", list(Season))
def test_season_is_complete(season: Season) -> None:
    e = season_entry(season)
    assert e.season is season
    assert e.name_en
    assert e.name_vi
    assert 9 <= len(e.palette) <= 16
    assert len(e.avoid) >= 3
    assert len(e.sources) >= 2
    assert all(src.url.startswith("https://") for src in e.sources)
    r = e.readings
    for axis in (r.undertone, r.value, r.chroma):
        for end in (axis.low, axis.high):
            assert end.vi
            assert end.en
    # a color goes in only when most sources agree: every one was backed by at least two
    assert all(len(c.agreed_by) >= 2 for c in (*e.palette, *e.avoid))
    known = {s.id for s in e.sources}
    assert all(set(c.agreed_by) <= known for c in (*e.palette, *e.avoid))
    assert set(e.name_vi_agreed_by) <= known


def test_season_names_are_unique() -> None:
    entries = SEASON_TABLE.values()
    assert len({e.name_en for e in entries}) == 12
    assert len({e.name_vi for e in entries}) == 12


@pytest.mark.parametrize("season", list(Season))
def test_no_color_is_in_both_palette_and_avoid_list(season: Season) -> None:
    e = season_entry(season)
    clashes = [
        (p.name, a.name, d)
        for p, a in product(e.palette, e.avoid)
        if (d := delta_e(p.hex, a.hex)) < SAME_COLOR_DELTA_E
    ]
    assert clashes == []


def test_clash_check_uses_perceptual_distance_not_hex_equality() -> None:
    # #0E0E0E and #000000 differ as hex strings but are the same black to the eye
    assert "#0E0E0E" != "#000000"
    assert delta_e("#0E0E0E", "#000000") < SAME_COLOR_DELTA_E
