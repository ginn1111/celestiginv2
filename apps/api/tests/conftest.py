"""Shared fixtures. Tests that need Postgres take `database_url` / `api_client` and are marked
`@pytest.mark.allow_hosts(["127.0.0.1", "::1"])` (pytest-socket blocks every socket otherwise).

Each pytest session migrates a private, uniquely named Postgres schema inside the database named
by `DATABASE_URL`, so runs from different worktrees or processes never see each other's rows.
Every test starts with empty tables.
"""

import uuid
from collections.abc import Iterator
from pathlib import Path

import psycopg
import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from psycopg import sql
from sqlalchemy.engine import make_url

from celestigin.http.app import create_app

API_ROOT = Path(__file__).resolve().parent.parent

LOCAL_HOSTS = ["127.0.0.1", "::1", "localhost"]


def _base_url() -> str:
    import os

    url = os.environ.get("DATABASE_URL")
    if not url:
        pytest.fail("DATABASE_URL is not set; point it at a Postgres database (see .env.example).")
    return url


@pytest.fixture(scope="session")
def migrated_schema_url() -> Iterator[str]:
    """URL whose connections use a fresh schema with every migration applied."""
    schema = f"test_{uuid.uuid4().hex}"
    base = make_url(_base_url()).set(drivername="postgresql")
    conninfo = base.render_as_string(hide_password=False)
    with psycopg.connect(conninfo, autocommit=True) as conn:
        conn.execute(sql.SQL("CREATE SCHEMA {}").format(sql.Identifier(schema)))
    url = base.update_query_dict({"options": f"-csearch_path={schema}"}).render_as_string(
        hide_password=False
    )
    try:
        config = Config(str(API_ROOT / "alembic.ini"))
        config.attributes["url"] = url
        command.upgrade(config, "head")
        yield url
    finally:
        with psycopg.connect(conninfo, autocommit=True) as conn:
            conn.execute(sql.SQL("DROP SCHEMA {} CASCADE").format(sql.Identifier(schema)))


@pytest.fixture
def database_url(migrated_schema_url: str) -> str:
    """The migrated schema's URL with every table emptied."""
    with psycopg.connect(
        make_url(migrated_schema_url).render_as_string(hide_password=False)
    ) as conn:
        tables = [
            row[0]
            for row in conn.execute(
                "SELECT tablename FROM pg_tables"
                " WHERE schemaname = current_schema() AND tablename <> 'alembic_version'"
            )
        ]
        if tables:
            names = sql.SQL(", ").join(sql.Identifier(t) for t in tables)
            conn.execute(sql.SQL("TRUNCATE {} CASCADE").format(names))
    return migrated_schema_url


@pytest.fixture
def db_conn(database_url: str) -> Iterator[psycopg.Connection]:
    """A plain psycopg connection into the test schema, for asserting on stored rows."""
    with psycopg.connect(make_url(database_url).render_as_string(hide_password=False)) as conn:
        yield conn


@pytest.fixture
def api_client(database_url: str) -> Iterator[TestClient]:
    """The real app over real Postgres. Cookies persist between calls like a browser."""
    with TestClient(create_app(database_url, secure_cookies=False)) as client:
        yield client
