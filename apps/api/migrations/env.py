"""Alembic environment: runs migrations against DATABASE_URL (or a URL a test passes in)."""

import os

from alembic import context
from sqlalchemy import create_engine

from celestigin.db.engine import sync_url
from celestigin.db.models import Base

config = context.config
target_metadata = Base.metadata


def run_migrations() -> None:
    url = config.attributes.get("url") or os.environ["DATABASE_URL"]
    engine = create_engine(sync_url(url))
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()
    engine.dispose()


run_migrations()
