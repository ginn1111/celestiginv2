"""Anonymous sessions: a cookie token maps to a `user_id`."""

import hashlib
import secrets
import uuid
from dataclasses import dataclass

from sqlalchemy.ext.asyncio import AsyncSession

from celestigin.db.models import Session, User

COOKIE_NAME = "celestigin_session"
COOKIE_MAX_AGE = 60 * 60 * 24 * 365


@dataclass(frozen=True)
class Resolved:
    user_id: uuid.UUID
    new_token: str | None
    """Set when a new user was created; the caller must send it as the session cookie."""


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


async def resolve_user(db: AsyncSession, token: str | None) -> Resolved:
    """The user for `token`. A missing, unknown or tampered token starts a new anonymous user."""
    if token:
        session = await db.get(Session, _hash(token))
        if session is not None:
            return Resolved(session.user_id, None)
    user = User()
    db.add(user)
    await db.flush()
    new_token = secrets.token_urlsafe(32)
    db.add(Session(token_hash=_hash(new_token), user_id=user.id))
    await db.commit()
    return Resolved(user.id, new_token)
