"""Managing Season Profiles over HTTP. Every action is followed by the invariant check: at most
one profile per Season, and exactly one Active Profile whenever any profile exists."""

import time
from typing import Any

import psycopg
import pytest
from fastapi.testclient import TestClient
from tests.profile.test_effective_profile import PINNED

from celestigin.profile import Season

pytestmark = pytest.mark.allow_hosts(["127.0.0.1", "::1", "localhost"])

_KEYS = ("vein", "jewelry", "sun", "depth", "contrast")


def _quiz(client: TestClient, season: Season) -> dict[str, Any]:
    response = client.post("/api/profiles/quiz", json=dict(zip(_KEYS, PINNED[season], strict=True)))
    assert response.status_code == 200
    return response.json()["profile"]


def _check_invariant(db_conn: psycopg.Connection) -> list[tuple[str, bool]]:
    db_conn.rollback()  # see the latest committed state
    rows = db_conn.execute("SELECT season, is_active FROM season_profiles").fetchall()
    seasons = [r[0] for r in rows]
    assert len(seasons) == len(set(seasons)), "two profiles for one Season"
    assert sum(1 for r in rows if r[1]) == (1 if rows else 0), "not exactly one Active Profile"
    return sorted(rows)


def _active(client: TestClient) -> dict[str, Any] | None:
    return client.get("/api/profiles/active").json()["profile"]


def test_the_switcher_lists_all_profiles(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    _quiz(api_client, Season.SOFT_AUTUMN)
    _quiz(api_client, Season.DEEP_WINTER)

    listed = api_client.get("/api/profiles").json()["profiles"]

    assert [p["season"] for p in listed] == ["soft_autumn", "deep_winter"]
    assert [p["is_active"] for p in listed] == [False, True]
    _check_invariant(db_conn)


def test_switching_makes_a_profile_active(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    first = _quiz(api_client, Season.SOFT_AUTUMN)
    _quiz(api_client, Season.DEEP_WINTER)

    response = api_client.post(f"/api/profiles/{first['id']}/activate")

    assert response.status_code == 200
    assert response.json()["profile"]["season"] == "soft_autumn"
    assert (_active(api_client) or {})["id"] == first["id"]
    assert _check_invariant(db_conn) == [("deep_winter", False), ("soft_autumn", True)]


def test_override_to_a_new_season_changes_the_season_and_keeps_the_suggestion(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    profile = _quiz(api_client, Season.SOFT_AUTUMN)

    response = api_client.post(
        f"/api/profiles/{profile['id']}/override", json={"season": "true_autumn"}
    )

    assert response.status_code == 200
    changed = response.json()["profile"]
    assert changed["id"] == profile["id"]
    assert changed["season"] == "true_autumn"
    assert changed["found_by"] == "override"
    assert changed["suggested_season"] == "soft_autumn"
    assert changed["axes"] == profile["axes"]
    assert changed["is_active"] is True
    assert _check_invariant(db_conn) == [("true_autumn", True)]


def test_a_second_override_still_remembers_the_first_suggestion(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    profile = _quiz(api_client, Season.SOFT_AUTUMN)
    api_client.post(f"/api/profiles/{profile['id']}/override", json={"season": "true_autumn"})

    again = api_client.post(
        f"/api/profiles/{profile['id']}/override", json={"season": "deep_autumn"}
    ).json()["profile"]

    assert (again["season"], again["suggested_season"]) == ("deep_autumn", "soft_autumn")
    _check_invariant(db_conn)


def test_override_to_an_owned_season_switches_and_leaves_the_edited_profile_alone(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    edited = _quiz(api_client, Season.SOFT_AUTUMN)
    owned = _quiz(api_client, Season.DEEP_WINTER)
    api_client.post(f"/api/profiles/{edited['id']}/activate")

    response = api_client.post(
        f"/api/profiles/{edited['id']}/override", json={"season": "deep_winter"}
    )

    assert response.json()["profile"]["id"] == owned["id"]
    assert (_active(api_client) or {})["id"] == owned["id"]
    rows = db_conn.execute(
        "SELECT season, found_by, suggested_season FROM season_profiles ORDER BY season"
    ).fetchall()
    assert rows == [("deep_winter", "quiz", "deep_winter"), ("soft_autumn", "quiz", "soft_autumn")]
    assert _check_invariant(db_conn) == [("deep_winter", True), ("soft_autumn", False)]


def test_override_to_the_current_season_changes_nothing(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    profile = _quiz(api_client, Season.SOFT_AUTUMN)

    changed = api_client.post(
        f"/api/profiles/{profile['id']}/override", json={"season": "soft_autumn"}
    ).json()["profile"]

    assert changed["found_by"] == "quiz"
    _check_invariant(db_conn)


def test_nickname_can_be_set_edited_and_cleared(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    profile = _quiz(api_client, Season.SOFT_AUTUMN)
    url = f"/api/profiles/{profile['id']}"

    assert api_client.patch(url, json={"nickname": "  Mẹ "}).json()["profile"]["nickname"] == "Mẹ"
    assert _active(api_client)["nickname"] == "Mẹ"  # pyright: ignore[reportOptionalSubscript]
    assert api_client.patch(url, json={"nickname": "Chị"}).json()["profile"]["nickname"] == "Chị"
    assert api_client.patch(url, json={"nickname": "  "}).json()["profile"]["nickname"] is None
    assert api_client.patch(url, json={"nickname": "x" * 61}).status_code == 422
    _check_invariant(db_conn)


def test_deleting_an_inactive_profile_keeps_the_active_one(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    first = _quiz(api_client, Season.SOFT_AUTUMN)
    second = _quiz(api_client, Season.DEEP_WINTER)

    response = api_client.delete(f"/api/profiles/{first['id']}")

    assert response.json()["profile"]["id"] == second["id"]
    assert _check_invariant(db_conn) == [("deep_winter", True)]


def test_deleting_the_active_profile_activates_the_most_recently_used(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    oldest = _quiz(api_client, Season.SOFT_AUTUMN)
    recent = _quiz(api_client, Season.DEEP_WINTER)
    newest = _quiz(api_client, Season.TRUE_SPRING)
    time.sleep(0.01)
    api_client.post(f"/api/profiles/{recent['id']}/activate")  # recent used after newest
    time.sleep(0.01)
    api_client.post(f"/api/profiles/{newest['id']}/activate")

    response = api_client.delete(f"/api/profiles/{newest['id']}")

    assert response.json()["profile"]["id"] == recent["id"]
    assert (_active(api_client) or {})["id"] == recent["id"]
    assert oldest["id"] != recent["id"]
    assert _check_invariant(db_conn) == [("deep_winter", True), ("soft_autumn", False)]


def test_deleting_the_last_profile_leaves_no_active_profile(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    profile = _quiz(api_client, Season.SOFT_AUTUMN)

    response = api_client.delete(f"/api/profiles/{profile['id']}")

    assert response.json() == {"profile": None}
    assert _active(api_client) is None
    assert _check_invariant(db_conn) == []


def test_a_quiz_retake_for_a_new_season_adds_and_activates(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    _quiz(api_client, Season.SOFT_AUTUMN)

    _quiz(api_client, Season.DEEP_WINTER)

    assert _check_invariant(db_conn) == [("deep_winter", True), ("soft_autumn", False)]


def test_a_retake_for_an_owned_season_refreshes_it_and_keeps_the_nickname(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    first = _quiz(api_client, Season.SOFT_AUTUMN)
    api_client.patch(f"/api/profiles/{first['id']}", json={"nickname": "Mẹ"})
    _quiz(api_client, Season.DEEP_WINTER)
    changed = dict(zip(_KEYS, PINNED[Season.SOFT_AUTUMN], strict=True)) | {"jewelry": "gold"}

    again = api_client.post("/api/profiles/quiz", json=changed).json()["profile"]

    assert (again["id"], again["nickname"], again["is_active"]) == (first["id"], "Mẹ", True)
    stored = db_conn.execute(
        "SELECT suggestion_input FROM season_profiles WHERE season = 'soft_autumn'"
    ).fetchone()
    assert stored is not None
    assert stored[0]["answers"]["jewelry"] == "gold"
    _check_invariant(db_conn)


def test_a_retake_landing_on_an_override_refreshes_its_sample_and_keeps_season_and_mark(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    profile = _quiz(api_client, Season.SOFT_AUTUMN)  # suggested soft_autumn
    api_client.post(f"/api/profiles/{profile['id']}/override", json={"season": "true_autumn"})
    before = db_conn.execute("SELECT suggestion_input, axes FROM season_profiles").fetchall()
    _quiz(api_client, Season.DEEP_WINTER)

    # A Suggestion for the overridden Season (true_autumn) lands on the Override.
    again = _quiz(api_client, Season.TRUE_AUTUMN)

    assert (again["id"], again["season"], again["found_by"]) == (
        profile["id"],
        "true_autumn",
        "override",
    )
    assert again["is_active"] is True
    after = db_conn.execute(
        "SELECT suggestion_input, axes FROM season_profiles WHERE season = 'true_autumn'"
    ).fetchall()
    assert after != before  # the new answers and their Breakdown replaced the old ones
    assert after[0][0]["answers"] == dict(zip(_KEYS, PINNED[Season.TRUE_AUTUMN], strict=True))
    assert _check_invariant(db_conn) == [("deep_winter", False), ("true_autumn", True)]


def test_a_suggestion_for_the_original_season_of_an_override_adds_a_separate_profile(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    profile = _quiz(api_client, Season.SOFT_AUTUMN)
    api_client.post(f"/api/profiles/{profile['id']}/override", json={"season": "true_autumn"})

    again = _quiz(api_client, Season.SOFT_AUTUMN)

    assert again["id"] != profile["id"]
    assert _check_invariant(db_conn) == [("soft_autumn", True), ("true_autumn", False)]


def test_another_users_profile_is_not_found(api_client: TestClient, database_url: str) -> None:
    from celestigin.http.app import create_app

    profile = _quiz(api_client, Season.SOFT_AUTUMN)
    with TestClient(create_app(database_url)) as other:
        pid = profile["id"]
        assert other.post(f"/api/profiles/{pid}/activate").status_code == 404
        assert (
            other.post(f"/api/profiles/{pid}/override", json={"season": "true_autumn"}).status_code
            == 404
        )
        assert other.patch(f"/api/profiles/{pid}", json={"nickname": "x"}).status_code == 404
        assert other.delete(f"/api/profiles/{pid}").status_code == 404
    assert _active(api_client) is not None


def test_an_override_appends_the_kept_season_to_the_history(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    profile = _quiz(api_client, Season.SOFT_AUTUMN)

    api_client.post(f"/api/profiles/{profile['id']}/override", json={"season": "true_autumn"})
    api_client.post(f"/api/profiles/{profile['id']}/override", json={"season": "true_autumn"})

    rows = db_conn.execute(
        "SELECT event, season, payload, profile_id = %s FROM suggestion_history"
        " WHERE event = 'override' ORDER BY seq",
        (profile["id"],),
    ).fetchall()
    assert rows == [("override", "true_autumn", {"from": "soft_autumn"}, True)]


def test_an_override_to_an_owned_season_is_recorded_too(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    edited = _quiz(api_client, Season.SOFT_AUTUMN)
    _quiz(api_client, Season.DEEP_WINTER)

    api_client.post(f"/api/profiles/{edited['id']}/override", json={"season": "deep_winter"})

    rows = db_conn.execute(
        "SELECT season, payload FROM suggestion_history WHERE event = 'override'"
    ).fetchall()
    assert rows == [("deep_winter", {"from": "soft_autumn"})]


def test_a_profile_never_reads_the_confirmation_of_another_for_the_same_suggestion(
    api_client: TestClient,
) -> None:
    # Soft Autumn is suggested, overridden to True Autumn, then suggested again: two profiles
    # now share the suggested Season, but each has its own Suggestion entry.
    first = _quiz(api_client, Season.SOFT_AUTUMN)
    api_client.post(f"/api/profiles/{first['id']}/override", json={"season": "true_autumn"})
    second = _quiz(api_client, Season.SOFT_AUTUMN)
    assert second["id"] != first["id"]

    confirmed = api_client.post("/api/profiles/active/looks-right").json()["profile"]

    assert confirmed["breakdown"]["looks_right"] is True
    listed = {p["id"]: p for p in api_client.get("/api/profiles").json()["profiles"]}
    assert listed[second["id"]]["breakdown"]["looks_right"] is True
    assert listed[first["id"]]["breakdown"]["looks_right"] is False
