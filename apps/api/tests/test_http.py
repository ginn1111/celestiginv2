import pytest
from fastapi.testclient import TestClient

from celestigin.http.app import create_app
from celestigin.profile import SEASON_TABLE, Season


def test_health_reports_ok() -> None:
    # No DB call happens, so no database is needed.
    with TestClient(create_app("postgresql://unused@localhost/unused")) as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
    assert "set-cookie" not in response.headers


@pytest.mark.allow_hosts(["127.0.0.1", "::1", "localhost"])
def test_secure_cookie_in_production(database_url: str) -> None:
    with TestClient(create_app(database_url, secure_cookies=True)) as client:
        response = client.get("/api/me")

    cookie = response.headers["set-cookie"].lower()
    assert "secure" in cookie
    assert "httponly" in cookie


def test_seasons_lists_the_twelve_with_both_names() -> None:
    with TestClient(create_app("postgresql://unused@localhost/unused")) as client:
        seasons = client.get("/api/seasons").json()["seasons"]

    assert len(seasons) == 12
    soft_autumn = next(s for s in seasons if s["season"] == "soft_autumn")
    assert (soft_autumn["name_en"], soft_autumn["name_vi"]) == ("Soft Autumn", "Thu Dịu")
    assert soft_autumn["key_hex"] == SEASON_TABLE[Season.SOFT_AUTUMN].palette[0].hex
    assert len({s["key_hex"] for s in seasons}) == 12, "two Seasons share a key color"
