import psycopg
import pytest
from fastapi.testclient import TestClient
from tests.profile.test_color_sample import SAMPLES

from celestigin.http.app import create_app
from celestigin.profile import Season

pytestmark = pytest.mark.allow_hosts(["127.0.0.1", "::1", "localhost"])

QUIZ = {
    "vein": "green",
    "jewelry": "both",
    "sun": "burns_then_tans",
    "depth": "medium",
    "contrast": "low",
}


def _fill(client: TestClient) -> None:
    assert client.post("/api/profiles/quiz", json=QUIZ).json()["status"] == "saved"
    client.post("/api/profiles/active/looks-right")
    client.post("/api/profiles/selfie/consent")
    body = {
        key: dict(zip("rgb", rgb, strict=True))
        for key, rgb in zip(("skin", "hair", "eyes"), SAMPLES[Season.SOFT_AUTUMN], strict=False)
    }
    assert client.post("/api/profiles/selfie", json=body).json()["status"] == "saved"


def _counts(db_conn: psycopg.Connection) -> tuple[int, int, int]:
    row = db_conn.execute(
        "SELECT (SELECT count(*) FROM season_profiles),"
        " (SELECT count(*) FROM suggestion_history),"
        " (SELECT count(*) FROM selfie_consents)"
    ).fetchone()
    assert row is not None
    return row


def test_delete_all_returns_the_user_to_a_first_time_visitor(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    _fill(api_client)
    assert all(n > 0 for n in _counts(db_conn))
    me = api_client.get("/api/me").json()

    assert api_client.delete("/api/me/data").status_code == 204

    assert _counts(db_conn) == (0, 0, 0)
    assert api_client.get("/api/profiles/active").json() == {"profile": None}
    assert api_client.get("/api/profiles").json() == {"profiles": []}
    assert api_client.get("/api/profiles/selfie/consent").json() == {"agreed": False}
    # Same anonymous user, and starting again works.
    assert api_client.get("/api/me").json() == me
    _fill(api_client)


def test_delete_all_with_no_data_is_fine(api_client: TestClient) -> None:
    assert api_client.delete("/api/me/data").status_code == 204


def test_delete_all_leaves_other_users_alone(
    api_client: TestClient, database_url: str, db_conn: psycopg.Connection
) -> None:
    with TestClient(create_app(database_url)) as other:
        _fill(other)
        before = _counts(db_conn)
        _fill(api_client)
        mine = tuple(a - b for a, b in zip(_counts(db_conn), before, strict=True))
        assert all(n > 0 for n in mine)

        api_client.delete("/api/me/data")

        assert _counts(db_conn) == before
        assert other.get("/api/profiles/active").json()["profile"] is not None
        assert other.get("/api/profiles/selfie/consent").json() == {"agreed": True}
