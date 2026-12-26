"""FastAPI dependencies shared by routers."""

import uuid
from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import Cookie, Depends, Request, Response
from sqlalchemy.ext.asyncio import AsyncSession

from celestigin.sessions import COOKIE_MAX_AGE, COOKIE_NAME, resolve_user


async def get_db(request: Request) -> AsyncIterator[AsyncSession]:
    async with request.app.state.sessionmaker() as session:
        yield session


DbSession = Annotated[AsyncSession, Depends(get_db)]


async def get_user_id(
    request: Request,
    response: Response,
    db: DbSession,
    token: Annotated[str | None, Cookie(alias=COOKIE_NAME)] = None,
) -> uuid.UUID:
    """The caller's anonymous `user_id`. Issues the session cookie when the caller has none."""
    resolved = await resolve_user(db, token)
    if resolved.new_token is not None:
        response.set_cookie(
            COOKIE_NAME,
            resolved.new_token,
            max_age=COOKIE_MAX_AGE,
            httponly=True,
            secure=request.app.state.secure_cookies,
            samesite="lax",
            path="/",
        )
    return resolved.user_id


CurrentUserId = Annotated[uuid.UUID, Depends(get_user_id)]
