import os
import uuid
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import async_sessionmaker

from celestigin.db.engine import make_engine
from celestigin.http.deps import CurrentUserId
from celestigin.http.me import router as me_router
from celestigin.http.profiles import router as profiles_router
from celestigin.http.seasons import router as seasons_router
from celestigin.http.selfie import router as selfie_router


class Health(BaseModel):
    status: Literal["ok"]


class Me(BaseModel):
    user_id: uuid.UUID


def create_app(database_url: str | None = None, *, secure_cookies: bool | None = None) -> FastAPI:
    """The API. `DATABASE_URL` and `APP_ENV` come from env unless passed (tests pass them)."""

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
        engine = make_engine(database_url or os.environ["DATABASE_URL"])
        app.state.sessionmaker = async_sessionmaker(engine, expire_on_commit=False)
        app.state.secure_cookies = (
            os.environ.get("APP_ENV") == "production" if secure_cookies is None else secure_cookies
        )
        yield
        await engine.dispose()

    app = FastAPI(title="Celestigin API", lifespan=lifespan)

    @app.get("/api/health")
    def health() -> Health:  # pyright: ignore[reportUnusedFunction]
        return Health(status="ok")

    @app.get("/api/me")
    def me(user_id: CurrentUserId) -> Me:  # pyright: ignore[reportUnusedFunction]
        return Me(user_id=user_id)

    app.include_router(me_router)
    app.include_router(profiles_router)
    app.include_router(seasons_router)
    app.include_router(selfie_router)

    return app


app = create_app()
