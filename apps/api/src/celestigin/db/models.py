"""Tables. Migrations in `apps/api/migrations/` are written by hand against these."""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
    UniqueConstraint,
    Uuid,
    false,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class User(Base):
    """An anonymous visitor. Every later record keys on `id`."""

    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Session(Base):
    """A session cookie, stored as the SHA-256 of its token so a DB leak cannot hijack sessions."""

    __tablename__ = "sessions"

    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class SeasonProfile(Base):
    """One Season a user holds. A user has at most one per Season and exactly one active whenever
    any exist (the database enforces "at most one"; `profile.store` keeps it at exactly one)."""

    __tablename__ = "season_profiles"
    __table_args__ = (
        UniqueConstraint("user_id", "season", name="uq_season_profiles_user_season"),
        # At most one Active Profile per user.
        Index(
            "uq_season_profiles_one_active",
            "user_id",
            unique=True,
            postgresql_where=text("is_active"),
        ),
        CheckConstraint("found_by IN ('quiz', 'selfie', 'override')", name="ck_found_by"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("users.id", ondelete="CASCADE"))
    season: Mapped[str] = mapped_column(String(32))
    # How the profile's Season was found: "quiz", "selfie" or "override".
    found_by: Mapped[str] = mapped_column(String(16))
    # The Season the Quiz or Selfie Check suggested. Differs from `season` after an Override.
    suggested_season: Mapped[str] = mapped_column(String(32))
    # What the suggestion was computed from: {"kind": "quiz", "answers": {...}} (a Color Sample
    # for a selfie). Replaced by the newest Suggestion; the append-only history lives apart.
    suggestion_input: Mapped[dict[str, Any]] = mapped_column(JSONB)
    # Slider positions of that suggestion: {"undertone": -1..1, "value": ..., "chroma": ...}.
    axes: Mapped[dict[str, float]] = mapped_column(JSONB)
    nickname: Mapped[str | None] = mapped_column(String(60))
    is_active: Mapped[bool] = mapped_column(Boolean, server_default=false())
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    last_used_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class SelfieConsent(Base):
    """The user agreed to the Selfie Check: only a Color Sample is saved, never the photo."""

    __tablename__ = "selfie_consents"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    agreed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
