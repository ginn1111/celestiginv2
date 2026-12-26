"""Season Profile rules against Postgres. The caller passes the session (RULES: no singletons)."""

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import delete, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from celestigin.db.models import SeasonProfile, SelfieConsent, SuggestionHistory, User
from celestigin.profile.axes import AxisPositions
from celestigin.profile.history import record_override, record_suggestion
from celestigin.profile.season_table import Season


class ProfileNotFoundError(LookupError):
    """The user has no profile with that id."""


async def _lock_user(db: AsyncSession, user_id: uuid.UUID) -> None:
    # Serialize per user so two requests cannot both pick the active profile.
    await db.execute(select(User.id).where(User.id == user_id).with_for_update())


async def _own_profile(
    db: AsyncSession, user_id: uuid.UUID, profile_id: uuid.UUID
) -> SeasonProfile:
    result = await db.execute(
        select(SeasonProfile).where(
            SeasonProfile.id == profile_id, SeasonProfile.user_id == user_id
        )
    )
    profile = result.scalar_one_or_none()
    if profile is None:
        raise ProfileNotFoundError(profile_id)
    return profile


async def _make_active(db: AsyncSession, profile: SeasonProfile) -> None:
    await db.execute(
        update(SeasonProfile)
        .where(
            SeasonProfile.user_id == profile.user_id,
            SeasonProfile.is_active,
            SeasonProfile.id != profile.id,
        )
        .values(is_active=False)
    )
    profile.is_active = True
    profile.last_used_at = datetime.now(UTC)


async def list_profiles(db: AsyncSession, user_id: uuid.UUID) -> list[SeasonProfile]:
    """All of the user's profiles, oldest first (a stable order for the switcher)."""
    result = await db.execute(
        select(SeasonProfile)
        .where(SeasonProfile.user_id == user_id)
        .order_by(SeasonProfile.created_at, SeasonProfile.id)
    )
    return list(result.scalars())


async def switch_profile(
    db: AsyncSession, user_id: uuid.UUID, profile_id: uuid.UUID
) -> SeasonProfile:
    """Make one of the user's profiles the Active Profile. Commits."""
    await _lock_user(db, user_id)
    profile = await _own_profile(db, user_id, profile_id)
    await _make_active(db, profile)
    await db.commit()
    return profile


async def override_season(
    db: AsyncSession, user_id: uuid.UUID, profile_id: uuid.UUID, season: Season
) -> SeasonProfile:
    """Override a profile's Season. Commits and returns the resulting Active Profile.

    To a Season the user has no profile for: the profile takes that Season and is marked
    "override"; its original Suggestion (`suggested_season`, input, axes) stays. To a Season the
    user already holds: that profile becomes active and the edited one is left untouched. Either
    way the Season the user kept is appended to the history.
    """
    await _lock_user(db, user_id)
    profile = await _own_profile(db, user_id, profile_id)
    if profile.season != season.value:
        await record_override(db, user_id, profile.id, was=Season(profile.season), kept=season)
        result = await db.execute(
            select(SeasonProfile).where(
                SeasonProfile.user_id == user_id, SeasonProfile.season == season.value
            )
        )
        existing = result.scalar_one_or_none()
        if existing is not None:
            profile = existing
        else:
            profile.season = season.value
            profile.found_by = "override"
    await _make_active(db, profile)
    await db.commit()
    return profile


async def set_nickname(
    db: AsyncSession, user_id: uuid.UUID, profile_id: uuid.UUID, nickname: str | None
) -> SeasonProfile:
    """Set, change or (with None) clear a profile's nickname. Commits."""
    await _lock_user(db, user_id)
    profile = await _own_profile(db, user_id, profile_id)
    profile.nickname = nickname
    await db.commit()
    return profile


async def delete_profile(
    db: AsyncSession, user_id: uuid.UUID, profile_id: uuid.UUID
) -> SeasonProfile | None:
    """Delete a profile. Deleting the Active Profile activates the most recently used remaining
    one. Returns the Active Profile afterwards, or None when the user has no profiles. Commits."""
    await _lock_user(db, user_id)
    profile = await _own_profile(db, user_id, profile_id)
    was_active = profile.is_active
    await db.execute(delete(SeasonProfile).where(SeasonProfile.id == profile.id))
    if was_active:
        result = await db.execute(
            select(SeasonProfile)
            .where(SeasonProfile.user_id == user_id)
            .order_by(SeasonProfile.last_used_at.desc(), SeasonProfile.created_at.desc())
            .limit(1)
        )
        successor = result.scalar_one_or_none()
        if successor is not None:
            successor.is_active = True
    await db.commit()
    return await get_active_profile(db, user_id)


async def get_active_profile(db: AsyncSession, user_id: uuid.UUID) -> SeasonProfile | None:
    result = await db.execute(
        select(SeasonProfile).where(SeasonProfile.user_id == user_id, SeasonProfile.is_active)
    )
    return result.scalar_one_or_none()


async def activate_suggestion(
    db: AsyncSession,
    user_id: uuid.UUID,
    *,
    season: Season,
    found_by: str,
    suggestion_input: dict[str, Any],
    axes: AxisPositions,
    event: str = "suggestion",
    candidates: tuple[Season, Season] | None = None,
) -> SeasonProfile:
    """Apply a single-Season Suggestion: save a new profile, or reactivate the user's existing
    one for that Season, make it the Active Profile and append the Suggestion to the history
    (``event`` is ``suggestion`` or ``pick``; a pick passes the two ``candidates``). Commits.

    An existing profile keeps its nickname. Its stored Suggestion (input, axes,
    ``suggested_season``) is replaced by the newest, and so is "found by", unless the user
    overrode it: an Override keeps its Season and its "override" mark.
    """
    await _lock_user(db, user_id)
    now = datetime.now(UTC)
    await db.execute(
        update(SeasonProfile)
        .where(
            SeasonProfile.user_id == user_id,
            SeasonProfile.is_active,
            SeasonProfile.season != season.value,
        )
        .values(is_active=False)
    )
    result = await db.execute(
        select(SeasonProfile).where(
            SeasonProfile.user_id == user_id, SeasonProfile.season == season.value
        )
    )
    profile = result.scalar_one_or_none()
    if profile is None:
        profile = SeasonProfile(
            user_id=user_id,
            season=season.value,
            found_by=found_by,
            suggested_season=season.value,
            suggestion_input=suggestion_input,
            axes=axes.model_dump(),
            is_active=True,
            last_used_at=now,
        )
        db.add(profile)
    else:
        if profile.found_by != "override":
            profile.found_by = found_by
        profile.suggested_season = season.value
        profile.suggestion_input = suggestion_input
        profile.axes = axes.model_dump()
        profile.is_active = True
        profile.last_used_at = now
    await db.flush()
    await record_suggestion(
        db,
        user_id,
        event=event,
        source=found_by,
        suggestion_input=suggestion_input,
        axes=axes,
        season=season,
        candidates=candidates,
        profile_id=profile.id,
    )
    await db.commit()
    return profile


async def has_selfie_consent(db: AsyncSession, user_id: uuid.UUID) -> bool:
    result = await db.execute(select(SelfieConsent.user_id).where(SelfieConsent.user_id == user_id))
    return result.scalar_one_or_none() is not None


async def agree_to_selfie(db: AsyncSession, user_id: uuid.UUID) -> None:
    """Record the one-time Selfie Check consent. Idempotent. Commits."""
    await db.execute(insert(SelfieConsent).values(user_id=user_id).on_conflict_do_nothing())
    await db.commit()


async def delete_all_user_data(db: AsyncSession, user_id: uuid.UUID) -> None:
    """Erase every Season Profile, the Suggestion history and the selfie consent of one user, so
    they look like a first-time visitor. The anonymous user and session rows stay: they hold no
    personal data and the cookie keeps working. Commits.

    History is append-only (a trigger rejects UPDATE), but DELETE is allowed, and one statement
    removes a whole user's rows including self references."""
    await _lock_user(db, user_id)
    await db.execute(delete(SuggestionHistory).where(SuggestionHistory.user_id == user_id))
    await db.execute(delete(SeasonProfile).where(SeasonProfile.user_id == user_id))
    await db.execute(delete(SelfieConsent).where(SelfieConsent.user_id == user_id))
    await db.commit()
