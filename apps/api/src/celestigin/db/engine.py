"""Engine construction. Every URL is normalised to the psycopg 3 driver."""

from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import AsyncEngine, create_async_engine


def sync_url(url: str) -> str:
    """`postgresql://...` as the SQLAlchemy psycopg dialect URL, password kept."""
    return make_url(url).set(drivername="postgresql+psycopg").render_as_string(hide_password=False)


def make_engine(url: str) -> AsyncEngine:
    # prepare_threshold=None turns prepared statements off: the Supabase transaction pooler
    # (and PgBouncer in compose.prod.yaml) cannot carry them across connections.
    return create_async_engine(sync_url(url), connect_args={"prepare_threshold": None})
