"""Selfie Breakdown extras: unnatural hair and eyes are skipped (and can be forced back in), and
the gold-or-silver answer is recorded and drives the close-call line."""

from typing import Any

import psycopg
import pytest
from fastapi.testclient import TestClient
from tests.profile.test_color_sample import SAMPLES
from tests.profile.test_effective_profile import PINNED
from tests.test_profiles_http import _body as quiz_body  # pyright: ignore[reportPrivateUsage]

from celestigin.profile import Season

pytestmark = pytest.mark.allow_hosts(["127.0.0.1", "::1", "localhost"])

Rgb3 = tuple[int, int, int]

SKIN, HAIR, EYES = SAMPLES[Season.TRUE_AUTUMN]
PURPLE_HAIR: Rgb3 = (150, 40, 170)  # vivid
PASTEL_PINK_HAIR: Rgb3 = (230, 160, 190)  # not vivid, but a hue nobody is born with
VIOLET_EYES: Rgb3 = (130, 90, 170)
RED_EYES: Rgb3 = (180, 60, 60)
GINGER_HAIR: Rgb3 = (200, 100, 40)
BLONDE_HAIR: Rgb3 = (230, 210, 170)
BLACK_HAIR: Rgb3 = (10, 10, 10)
GRAY_HAIR: Rgb3 = (170, 170, 170)
BLUE_EYES: Rgb3 = (70, 120, 180)


def _rgb(c: Rgb3 | None) -> dict[str, int] | None:
    return None if c is None else dict(zip("rgb", c, strict=True))


def _body(
    skin: Rgb3 = SKIN, hair: Rgb3 | None = HAIR, eyes: Rgb3 | None = EYES, **extra: Any
) -> dict[str, Any]:
    return {"skin": _rgb(skin), "hair": _rgb(hair), "eyes": _rgb(eyes), **extra}


def _selfie(api_client: TestClient, body: dict[str, Any]) -> dict[str, Any]:
    api_client.post("/api/profiles/selfie/consent")
    response = api_client.post("/api/profiles/selfie", json=body)
    assert response.status_code == 200
    result = response.json()
    if result["status"] == "needs_choice":  # a close call: take the first candidate
        pick = {
            "sample": {k: body[k] for k in ("skin", "hair", "eyes")},
            "season": result["candidates"][0]["season"],
            "include": body.get("include", []),
        }
        result = api_client.post("/api/profiles/selfie/pick", json=pick).json()
    assert result["status"] == "saved"
    return result["profile"]


def _skipped(profile: dict[str, Any]) -> list[tuple[str, str]]:
    return [(s["feature"], s["reason"]) for s in profile["breakdown"]["selfie"]["skipped"]]


@pytest.mark.parametrize("hair", [SAMPLES[s][1] for s in Season] + [GINGER_HAIR, BLONDE_HAIR])
def test_natural_hair_is_kept(api_client: TestClient, hair: Rgb3) -> None:
    profile = _selfie(api_client, _body(hair=hair))

    assert _skipped(profile) == []
    assert profile["breakdown"]["selfie"]["used"]["hair"] == _rgb(hair)


@pytest.mark.parametrize("hair", [BLACK_HAIR, GRAY_HAIR])
def test_black_and_gray_hair_are_natural_whatever_their_tint(
    api_client: TestClient, hair: Rgb3
) -> None:
    assert _skipped(_selfie(api_client, _body(hair=hair))) == []


@pytest.mark.parametrize(
    ("hair", "reason"),
    [(PURPLE_HAIR, "vivid"), ((230, 90, 0), "vivid"), (PASTEL_PINK_HAIR, "outside_natural")],
)
def test_dyed_hair_is_skipped_and_scoring_works_without_it(
    api_client: TestClient, hair: Rgb3, reason: str
) -> None:
    dyed = _selfie(api_client, _body(hair=hair))
    without_hair = _selfie(api_client, _body(hair=None))

    assert _skipped(dyed) == [("hair", reason)]
    assert dyed["breakdown"]["selfie"]["used"]["hair"] is None
    # What was sent stays on record; it is only left out of the score.
    assert dyed["breakdown"]["selfie"]["sample"]["hair"] == _rgb(hair)
    assert dyed["axes"] == without_hair["axes"]


@pytest.mark.parametrize(
    ("eyes", "reason"), [(VIOLET_EYES, "outside_natural"), (RED_EYES, "vivid")]
)
def test_colored_lenses_are_skipped(api_client: TestClient, eyes: Rgb3, reason: str) -> None:
    profile = _selfie(api_client, _body(eyes=eyes))

    assert _skipped(profile) == [("eyes", reason)]


def test_natural_eye_colors_are_kept(api_client: TestClient) -> None:
    assert _skipped(_selfie(api_client, _body(eyes=BLUE_EYES))) == []


def test_missing_hair_and_eyes_are_reported_as_missing(api_client: TestClient) -> None:
    profile = _selfie(api_client, _body(hair=None, eyes=None))

    assert _skipped(profile) == [("hair", "missing"), ("eyes", "missing")]


def test_forcing_dyed_hair_in_rescores_with_it(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    skipped = _selfie(api_client, _body(hair=PURPLE_HAIR))

    forced = _selfie(api_client, _body(hair=PURPLE_HAIR, include=["hair"]))

    selfie = forced["breakdown"]["selfie"]
    assert selfie["skipped"] == []
    assert selfie["included"] == ["hair"]
    assert selfie["used"]["hair"] == _rgb(PURPLE_HAIR)
    assert forced["axes"] != skipped["axes"]
    stored = db_conn.execute(
        "SELECT suggestion_input->'include' FROM season_profiles WHERE is_active"
    ).fetchone()
    assert stored == (["hair"],)


def test_a_forced_include_does_not_rescue_missing_hair(api_client: TestClient) -> None:
    profile = _selfie(api_client, _body(hair=None, include=["hair"]))

    assert _skipped(profile) == [("hair", "missing")]


def test_picking_a_candidate_keeps_the_forced_include(api_client: TestClient) -> None:
    api_client.post("/api/profiles/selfie/consent")
    body = _body(hair=PURPLE_HAIR, include=["hair"])
    sample = {k: body[k] for k in ("skin", "hair", "eyes")}
    first = api_client.post("/api/profiles/selfie", json=body).json()
    season = (
        first["profile"]["season"]
        if first["status"] == "saved"
        else first["candidates"][0]["season"]
    )

    response = api_client.post(
        "/api/profiles/selfie/pick", json={"sample": sample, "season": season, "include": ["hair"]}
    )

    assert response.status_code == 200
    assert response.json()["profile"]["breakdown"]["selfie"]["included"] == ["hair"]


def test_the_swatches_come_back_after_a_reload(api_client: TestClient) -> None:
    _selfie(api_client, _body(hair=PURPLE_HAIR))

    active = api_client.get("/api/profiles/active").json()["profile"]

    selfie = active["breakdown"]["selfie"]
    assert selfie["used"]["skin"] == _rgb(SKIN)
    assert selfie["used"]["eyes"] == _rgb(EYES)
    assert selfie["skipped"] == [{"feature": "hair", "reason": "vivid"}]


def test_a_quiz_profile_has_no_selfie_extras(api_client: TestClient) -> None:
    response = api_client.post("/api/profiles/quiz", json=quiz_body(PINNED[Season.SOFT_AUTUMN]))

    assert response.json()["profile"]["breakdown"]["selfie"] is None


def _undertone(profile: dict[str, Any]) -> dict[str, Any]:
    return next(s for s in profile["breakdown"]["sliders"] if s["axis"] == "undertone")


def test_a_gold_answer_that_agrees_changes_nothing(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    before = _selfie(api_client, _body())

    response = api_client.post("/api/profiles/active/gold-silver", json={"answer": "gold"})

    profile = response.json()["profile"]
    assert profile["season"] == before["season"]
    assert profile["breakdown"]["selfie"]["gold_silver"] == "gold"
    assert _undertone(profile)["close_call"] is False


def test_a_silver_answer_for_warm_skin_suggests_the_neighboring_season(
    api_client: TestClient,
) -> None:
    before = _selfie(api_client, _body())
    assert _undertone(before)["position"] > 0.15

    response = api_client.post("/api/profiles/active/gold-silver", json={"answer": "silver"})

    profile = response.json()["profile"]
    undertone = _undertone(profile)
    assert profile["season"] == before["season"]  # the answer never changes the Season
    assert undertone["close_call"] is True
    assert undertone["neighbor"]["season"] != before["season"]
    # Reopening shows the same line.
    assert _undertone(api_client.get("/api/profiles/active").json()["profile"]) == undertone


def test_a_gold_answer_for_cool_skin_suggests_the_neighboring_season(
    api_client: TestClient,
) -> None:
    skin, hair, eyes = SAMPLES[Season.TRUE_SUMMER]
    before = _selfie(api_client, _body(skin, hair, eyes))
    assert _undertone(before)["position"] < -0.15

    profile = api_client.post("/api/profiles/active/gold-silver", json={"answer": "gold"}).json()[
        "profile"
    ]

    assert _undertone(profile)["close_call"] is True
    assert profile["season"] == before["season"]


def test_answers_are_recorded_in_the_history_and_the_newest_wins(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    _selfie(api_client, _body())
    api_client.post("/api/profiles/active/gold-silver", json={"answer": "silver"})
    api_client.post("/api/profiles/active/gold-silver", json={"answer": "silver"})
    profile = api_client.post("/api/profiles/active/gold-silver", json={"answer": "gold"}).json()[
        "profile"
    ]

    rows = db_conn.execute(
        "SELECT a.payload, a.ref_id = s.id FROM suggestion_history a "
        "JOIN suggestion_history s ON s.event = 'suggestion' "
        "WHERE a.event = 'gold_silver_answer' ORDER BY a.seq"
    ).fetchall()

    assert rows == [({"answer": "silver"}, True), ({"answer": "gold"}, True)]
    assert profile["breakdown"]["selfie"]["gold_silver"] == "gold"
    assert _undertone(profile)["close_call"] is False


def test_a_retake_asks_the_gold_or_silver_question_again(api_client: TestClient) -> None:
    _selfie(api_client, _body())
    api_client.post("/api/profiles/active/gold-silver", json={"answer": "silver"})

    retaken = _selfie(api_client, _body())

    assert retaken["breakdown"]["selfie"]["gold_silver"] is None  # a new Suggestion, asked again
    skin, hair, eyes = SAMPLES[Season.TRUE_SUMMER]
    other = _selfie(api_client, _body(skin, hair, eyes))
    assert other["breakdown"]["selfie"]["gold_silver"] is None


def test_gold_silver_needs_a_selfie_suggestion(api_client: TestClient) -> None:
    assert (
        api_client.post("/api/profiles/active/gold-silver", json={"answer": "gold"}).status_code
        == 404
    )
    api_client.post("/api/profiles/quiz", json=quiz_body(PINNED[Season.SOFT_AUTUMN]))

    assert (
        api_client.post("/api/profiles/active/gold-silver", json={"answer": "gold"}).status_code
        == 409
    )


def test_gold_silver_rejects_other_answers(api_client: TestClient) -> None:
    _selfie(api_client, _body())

    response = api_client.post("/api/profiles/active/gold-silver", json={"answer": "bronze"})

    assert response.status_code == 422
