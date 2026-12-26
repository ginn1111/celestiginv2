from typing import Any

import psycopg
import pytest
from fastapi.testclient import TestClient
from tests.profile.test_effective_profile import PINNED, TIES

from celestigin.profile import SEASON_TABLE, Season

pytestmark = pytest.mark.allow_hosts(["127.0.0.1", "::1", "localhost"])

_KEYS = ("vein", "jewelry", "sun", "depth", "contrast")


def _body(answers: tuple[str, ...]) -> dict[str, str]:
    return dict(zip(_KEYS, answers, strict=True))


def _rows(db_conn: psycopg.Connection) -> list[tuple[Any, ...]]:
    return db_conn.execute(
        "SELECT season, is_active, found_by, suggested_season FROM season_profiles ORDER BY season"
    ).fetchall()


def test_a_visitor_with_no_profile_has_no_active_profile(api_client: TestClient) -> None:
    response = api_client.get("/api/profiles/active")

    assert response.status_code == 200
    assert response.json() == {"profile": None}


@pytest.mark.parametrize(("season", "answers"), PINNED.items(), ids=lambda v: str(v))
def test_quiz_saves_the_expected_season_as_the_active_profile(
    api_client: TestClient, db_conn: psycopg.Connection, season: Season, answers: tuple[str, ...]
) -> None:
    response = api_client.post("/api/profiles/quiz", json=_body(answers))

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "saved"
    profile = body["profile"]
    assert profile["season"] == season
    assert profile["is_active"] is True
    assert profile["found_by"] == "quiz"
    assert profile["suggested_season"] == season
    assert {"undertone", "value", "chroma"} == set(profile["axes"])
    entry = SEASON_TABLE[season]
    assert profile["name_en"] == entry.name_en
    assert profile["name_vi"] == entry.name_vi
    assert [c["hex"] for c in profile["palette"]] == [c.hex for c in entry.palette]
    assert [c["hex"] for c in profile["avoid"]] == [c.hex for c in entry.avoid]
    assert _rows(db_conn) == [(season.value, True, "quiz", season.value)]
    assert api_client.get("/api/profiles/active").json()["profile"]["id"] == profile["id"]


@pytest.mark.parametrize(("answers", "candidates"), TIES.items(), ids=lambda v: str(v))
def test_a_tie_returns_both_candidates_and_saves_nothing(
    api_client: TestClient,
    db_conn: psycopg.Connection,
    answers: tuple[str, ...],
    candidates: tuple[Season, Season],
) -> None:
    response = api_client.post("/api/profiles/quiz", json=_body(answers))

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "needs_choice"
    assert tuple(c["season"] for c in body["candidates"]) == candidates
    assert body["candidates"][0]["name_vi"] == SEASON_TABLE[candidates[0]].name_vi
    assert _rows(db_conn) == []
    assert api_client.get("/api/profiles/active").json() == {"profile": None}


def test_picking_a_candidate_saves_it_as_active(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    answers, (first, second) = next(iter(TIES.items()))

    response = api_client.post(
        "/api/profiles/quiz/pick", json={"answers": _body(answers), "season": second}
    )

    assert response.status_code == 200
    profile = response.json()["profile"]
    assert profile["season"] == second
    assert profile["is_active"] is True
    assert profile["found_by"] == "quiz"
    assert _rows(db_conn) == [(second.value, True, "quiz", second.value)]
    assert first != second


def test_picking_a_season_that_is_not_a_candidate_is_rejected(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    answers = next(iter(TIES))

    response = api_client.post(
        "/api/profiles/quiz/pick", json={"answers": _body(answers), "season": "deep_autumn"}
    )

    assert response.status_code == 422
    assert _rows(db_conn) == []


def test_a_clear_result_accepts_a_pick_of_that_season_only(api_client: TestClient) -> None:
    answers = PINNED[Season.SOFT_AUTUMN]

    wrong = api_client.post(
        "/api/profiles/quiz/pick", json={"answers": _body(answers), "season": "soft_summer"}
    )
    right = api_client.post(
        "/api/profiles/quiz/pick", json={"answers": _body(answers), "season": "soft_autumn"}
    )

    assert wrong.status_code == 422
    assert right.status_code == 200


def test_a_suggestion_for_an_owned_season_activates_the_existing_profile(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    first = api_client.post("/api/profiles/quiz", json=_body(PINNED[Season.SOFT_AUTUMN])).json()
    api_client.post("/api/profiles/quiz", json=_body(PINNED[Season.DEEP_WINTER]))
    assert [r[:2] for r in _rows(db_conn)] == [("deep_winter", True), ("soft_autumn", False)]
    db_conn.execute("UPDATE season_profiles SET nickname = 'Mẹ' WHERE season = 'soft_autumn'")
    db_conn.commit()

    again = api_client.post("/api/profiles/quiz", json=_body(PINNED[Season.SOFT_AUTUMN])).json()

    assert again["profile"]["id"] == first["profile"]["id"]
    assert again["profile"]["nickname"] == "Mẹ"
    assert [r[:2] for r in _rows(db_conn)] == [("deep_winter", False), ("soft_autumn", True)]


def test_a_new_quiz_replaces_the_stored_suggestion_of_a_quiz_profile(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    api_client.post("/api/profiles/quiz", json=_body(PINNED[Season.SOFT_AUTUMN]))
    changed = {**_body(PINNED[Season.SOFT_AUTUMN]), "jewelry": "gold"}

    response = api_client.post("/api/profiles/quiz", json=changed)

    assert response.json()["profile"]["season"] == "soft_autumn"
    stored = db_conn.execute("SELECT suggestion_input FROM season_profiles").fetchone()
    assert stored is not None
    assert stored[0]["answers"]["jewelry"] == "gold"


def test_a_retake_on_an_override_refreshes_the_suggestion_and_keeps_the_mark(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    api_client.post("/api/profiles/quiz", json=_body(PINNED[Season.SOFT_AUTUMN]))
    db_conn.execute(
        "UPDATE season_profiles SET found_by = 'override', suggested_season = 'true_autumn'"
    )
    db_conn.commit()

    api_client.post("/api/profiles/quiz", json=_body(PINNED[Season.SOFT_AUTUMN]))

    assert _rows(db_conn) == [("soft_autumn", True, "override", "soft_autumn")]


def test_profiles_belong_to_the_session(api_client: TestClient, database_url: str) -> None:
    api_client.post("/api/profiles/quiz", json=_body(PINNED[Season.SOFT_AUTUMN]))
    from celestigin.http.app import create_app

    with TestClient(create_app(database_url)) as other:
        assert other.get("/api/profiles/active").json() == {"profile": None}


def test_unknown_answers_are_rejected(api_client: TestClient) -> None:
    body = _body(PINNED[Season.SOFT_AUTUMN]) | {"vein": "purple"}

    assert api_client.post("/api/profiles/quiz", json=body).status_code == 422


def test_the_database_allows_one_profile_per_season_and_one_active(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    api_client.post("/api/profiles/quiz", json=_body(PINNED[Season.SOFT_AUTUMN]))
    user_id = db_conn.execute("SELECT user_id FROM season_profiles").fetchone()
    assert user_id is not None
    insert = (
        "INSERT INTO season_profiles (id, user_id, season, found_by, suggested_season,"
        " suggestion_input, axes, is_active)"
        " VALUES (gen_random_uuid(), %s, %s, 'quiz', %s, '{}', '{}', %s)"
    )

    with pytest.raises(psycopg.errors.UniqueViolation):
        db_conn.execute(insert, (user_id[0], "soft_autumn", "soft_autumn", False))
    db_conn.rollback()
    with pytest.raises(psycopg.errors.UniqueViolation):
        db_conn.execute(insert, (user_id[0], "deep_winter", "deep_winter", True))


# --- Season Breakdown and the Suggestion history ---

CLOSE_ANSWERS = ("green", "both", "burns_then_tans", "medium", "low")  # Value sits at 0


def _history(db_conn: psycopg.Connection) -> list[tuple[Any, ...]]:
    return db_conn.execute(
        "SELECT event, source, season, candidates, ref_id FROM suggestion_history ORDER BY seq"
    ).fetchall()


def test_quiz_returns_the_breakdown_with_slider_positions_and_close_calls(
    api_client: TestClient,
) -> None:
    body = api_client.post("/api/profiles/quiz", json=_body(CLOSE_ANSWERS)).json()

    breakdown = body["profile"]["breakdown"]
    sliders = {s["axis"]: s for s in breakdown["sliders"]}
    assert set(sliders) == {"undertone", "value", "chroma"}
    assert sliders["undertone"]["close_call"] is False
    assert sliders["undertone"]["neighbor"] is None
    assert sliders["value"]["position"] == 0
    assert sliders["value"]["close_call"] is True
    assert sliders["value"]["neighbor"]["season"] in {s.value for s in Season}
    assert sliders["value"]["neighbor"]["name_en"]
    assert sliders["value"]["reading"]["en"]
    assert [e["question"] for e in sliders["undertone"]["effects"]] == ["vein"]
    assert breakdown["looks_right"] is False


def test_each_suggestion_appends_a_history_entry(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    api_client.post("/api/profiles/quiz", json=_body(PINNED[Season.SOFT_AUTUMN]))
    api_client.post("/api/profiles/quiz", json=_body(PINNED[Season.TRUE_WINTER]))

    assert _history(db_conn) == [
        ("suggestion", "quiz", "soft_autumn", None, None),
        ("suggestion", "quiz", "true_winter", None, None),
    ]


def test_a_tie_and_its_pick_are_two_entries_and_the_pick_is_not_an_override(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    answers, (first, second) = next(iter(TIES.items()))

    api_client.post("/api/profiles/quiz", json=_body(answers))
    picked = api_client.post(
        "/api/profiles/quiz/pick", json={"answers": _body(answers), "season": second}
    ).json()

    assert _history(db_conn) == [
        ("suggestion", "quiz", None, [first, second], None),
        ("pick", "quiz", second, [first, second], None),
    ]
    assert picked["profile"]["found_by"] == "quiz"


def test_looks_right_appends_a_confirmation_once_and_leaves_earlier_entries_alone(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    api_client.post("/api/profiles/quiz", json=_body(PINNED[Season.SOFT_AUTUMN]))
    before = db_conn.execute("SELECT * FROM suggestion_history").fetchall()

    first = api_client.post("/api/profiles/active/looks-right")
    again = api_client.post("/api/profiles/active/looks-right")

    assert first.status_code == again.status_code == 200
    assert first.json()["profile"]["breakdown"]["looks_right"] is True
    rows = _history(db_conn)
    assert [r[0] for r in rows] == ["suggestion", "looks_right"]
    entry_id = db_conn.execute("SELECT id FROM suggestion_history WHERE event='suggestion'")
    assert rows[1][4] == entry_id.fetchone()[0]  # pyright: ignore[reportOptionalSubscript]
    assert db_conn.execute("SELECT * FROM suggestion_history").fetchall()[:1] == before
    assert api_client.get("/api/profiles/active").json()["profile"]["breakdown"]["looks_right"]


def test_a_saved_profile_shows_its_stored_breakdown_later(api_client: TestClient) -> None:
    saved = api_client.post("/api/profiles/quiz", json=_body(CLOSE_ANSWERS)).json()["profile"]

    later = api_client.get("/api/profiles/active").json()["profile"]

    assert later["breakdown"] == saved["breakdown"]


def test_looks_right_without_a_profile_is_a_404(api_client: TestClient) -> None:
    assert api_client.post("/api/profiles/active/looks-right").status_code == 404


def test_history_rows_cannot_be_updated(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    api_client.post("/api/profiles/quiz", json=_body(PINNED[Season.SOFT_AUTUMN]))

    with pytest.raises(psycopg.errors.RaiseException, match="append-only"):
        db_conn.execute("UPDATE suggestion_history SET season = 'true_winter'")
    db_conn.rollback()

    assert _history(db_conn)[0][2] == "soft_autumn"
