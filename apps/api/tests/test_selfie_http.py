from typing import Any

import psycopg
import pytest
from fastapi.testclient import TestClient
from tests.profile.test_color_sample import (
    SAMPLES,
    SKIN_ONLY,
    TIE_SAMPLE,
    TIE_SEASONS,
)

from celestigin.profile import SEASON_TABLE, Season

pytestmark = pytest.mark.allow_hosts(["127.0.0.1", "::1", "localhost"])


def _rgb(c: tuple[int, int, int]) -> dict[str, int]:
    return dict(zip("rgb", c, strict=True))


def _body(
    skin: tuple[int, int, int],
    hair: tuple[int, int, int] | None = None,
    eyes: tuple[int, int, int] | None = None,
) -> dict[str, Any]:
    return {
        "skin": _rgb(skin),
        "hair": None if hair is None else _rgb(hair),
        "eyes": None if eyes is None else _rgb(eyes),
    }


def _profiles(db_conn: psycopg.Connection) -> list[tuple[Any, ...]]:
    return db_conn.execute(
        "SELECT season, is_active, found_by, suggested_season FROM season_profiles ORDER BY season"
    ).fetchall()


def test_consent_is_not_given_until_the_user_agrees(api_client: TestClient) -> None:
    assert api_client.get("/api/profiles/selfie/consent").json() == {"agreed": False}

    assert api_client.post("/api/profiles/selfie/consent").json() == {"agreed": True}
    assert api_client.post("/api/profiles/selfie/consent").json() == {"agreed": True}

    assert api_client.get("/api/profiles/selfie/consent").json() == {"agreed": True}


def test_consent_belongs_to_the_session(api_client: TestClient, database_url: str) -> None:
    from celestigin.http.app import create_app

    api_client.post("/api/profiles/selfie/consent")

    with TestClient(create_app(database_url)) as other:
        assert other.get("/api/profiles/selfie/consent").json() == {"agreed": False}


def test_a_selfie_suggestion_is_refused_without_consent(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    sample = _body(*SAMPLES[Season.SOFT_AUTUMN])

    assert api_client.post("/api/profiles/selfie", json=sample).status_code == 403
    pick = {"sample": sample, "season": "soft_autumn"}
    assert api_client.post("/api/profiles/selfie/pick", json=pick).status_code == 403
    assert _profiles(db_conn) == []


@pytest.mark.parametrize(("season", "colors"), SAMPLES.items(), ids=lambda v: str(v))
def test_a_color_sample_saves_the_expected_season(
    api_client: TestClient,
    db_conn: psycopg.Connection,
    season: Season,
    colors: tuple[tuple[int, int, int], ...],
) -> None:
    api_client.post("/api/profiles/selfie/consent")

    response = api_client.post("/api/profiles/selfie", json=_body(*colors))

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "saved"
    profile = body["profile"]
    assert profile["season"] == season
    assert profile["found_by"] == "selfie"
    assert profile["is_active"] is True
    assert {"undertone", "value", "chroma"} == set(profile["axes"])
    assert [c["hex"] for c in profile["palette"]] == [c.hex for c in SEASON_TABLE[season].palette]
    assert _profiles(db_conn) == [(season.value, True, "selfie", season.value)]
    stored = db_conn.execute("SELECT suggestion_input FROM season_profiles").fetchone()
    assert stored is not None
    assert stored[0] == {"kind": "selfie", "sample": _body(*colors)}


@pytest.mark.parametrize(("season", "skin"), SKIN_ONLY.items(), ids=lambda v: str(v))
def test_a_skin_only_color_sample_is_accepted(
    api_client: TestClient, season: Season, skin: tuple[int, int, int]
) -> None:
    api_client.post("/api/profiles/selfie/consent")

    response = api_client.post("/api/profiles/selfie", json={"skin": _rgb(skin)})

    assert response.status_code == 200
    assert response.json()["profile"]["season"] == season


def test_a_close_call_returns_both_candidates_and_saves_nothing(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    api_client.post("/api/profiles/selfie/consent")

    response = api_client.post("/api/profiles/selfie", json=_body(*TIE_SAMPLE))

    body = response.json()
    assert body["status"] == "needs_choice"
    assert {c["season"] for c in body["candidates"]} == {s.value for s in TIE_SEASONS}
    assert {"undertone", "value", "chroma"} == set(body["axes"])
    assert _profiles(db_conn) == []


def test_picking_a_candidate_saves_it(api_client: TestClient, db_conn: psycopg.Connection) -> None:
    api_client.post("/api/profiles/selfie/consent")

    response = api_client.post(
        "/api/profiles/selfie/pick", json={"sample": _body(*TIE_SAMPLE), "season": "true_autumn"}
    )

    assert response.status_code == 200
    assert response.json()["profile"]["found_by"] == "selfie"
    assert _profiles(db_conn) == [("true_autumn", True, "selfie", "true_autumn")]


def test_picking_a_season_that_is_not_a_candidate_is_rejected(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    api_client.post("/api/profiles/selfie/consent")

    response = api_client.post(
        "/api/profiles/selfie/pick", json={"sample": _body(*TIE_SAMPLE), "season": "deep_winter"}
    )

    assert response.status_code == 422
    assert _profiles(db_conn) == []


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"skin": {"r": 300, "g": 0, "b": 0}},
        {"skin": {"r": 1, "g": 2, "b": 3}, "photo": "data:image/png;base64,AAAA"},
    ],
    ids=["no-skin", "channel-out-of-range", "extra-field"],
)
def test_a_malformed_color_sample_is_rejected(api_client: TestClient, body: dict[str, Any]) -> None:
    api_client.post("/api/profiles/selfie/consent")

    assert api_client.post("/api/profiles/selfie", json=body).status_code == 422


def test_selfie_suggestions_are_appended_to_the_history(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    api_client.post("/api/profiles/selfie/consent")
    api_client.post("/api/profiles/selfie", json=_body(*TIE_SAMPLE))
    api_client.post(
        "/api/profiles/selfie/pick", json={"sample": _body(*TIE_SAMPLE), "season": "true_autumn"}
    )

    rows = db_conn.execute(
        "SELECT event, source, season FROM suggestion_history ORDER BY seq"
    ).fetchall()

    assert rows == [("suggestion", "selfie", None), ("pick", "selfie", "true_autumn")]
