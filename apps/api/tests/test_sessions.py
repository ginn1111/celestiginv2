import psycopg
import pytest
from fastapi.testclient import TestClient

from celestigin.sessions import COOKIE_NAME

pytestmark = pytest.mark.allow_hosts(["127.0.0.1", "::1", "localhost"])


def _user_count(conn: psycopg.Connection) -> int:
    row = conn.execute("SELECT count(*) FROM users").fetchone()
    assert row is not None
    return row[0]


def test_new_visitor_gets_a_cookie_and_a_user(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    response = api_client.get("/api/me")

    assert response.status_code == 200
    cookie = response.headers["set-cookie"].lower()
    assert f"{COOKIE_NAME}=" in cookie
    assert "httponly" in cookie
    assert "secure" not in cookie.replace("samesite", "")
    stored = db_conn.execute("SELECT id FROM users").fetchall()
    assert [str(row[0]) for row in stored] == [response.json()["user_id"]]


def test_returning_visitor_resolves_to_the_same_user(
    api_client: TestClient, db_conn: psycopg.Connection
) -> None:
    first = api_client.get("/api/me")
    second = api_client.get("/api/me")

    assert second.json() == first.json()
    assert "set-cookie" not in second.headers
    assert _user_count(db_conn) == 1


@pytest.mark.parametrize("cookie", ["not-a-real-token", ""])
def test_unknown_or_tampered_cookie_starts_a_new_user(
    api_client: TestClient, db_conn: psycopg.Connection, cookie: str
) -> None:
    original = api_client.get("/api/me").json()["user_id"]
    token = api_client.cookies[COOKIE_NAME]
    api_client.cookies.clear()
    api_client.cookies.set(COOKIE_NAME, cookie or token[:-1] + ("A" if token[-1] != "A" else "B"))

    response = api_client.get("/api/me")

    assert response.status_code == 200
    assert response.json()["user_id"] != original
    assert COOKIE_NAME in response.headers["set-cookie"]
    assert _user_count(db_conn) == 2
