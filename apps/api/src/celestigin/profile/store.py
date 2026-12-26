"""Season Profile rules against Postgres. The caller passes the session (RULES: no singletons)."""

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from celestigin.db.models import SeasonProfile, SelfieConsent, User
from celestigin.profile.axes import AxisPositions
from celestigin.profile.season_table import Season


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
) -> SeasonProfile:
    """Apply a single-Season Suggestion: save a new profile, or reactivate the user's existing
    one for that Season, and make it the Active Profile. Commits.

    An existing profile keeps its nickname. Its stored suggestion (input, axes, how it was found)
    is replaced by the newest, unless the user overrode it: an Override's "found by" and original
    Suggestion stay.
    """
    # Serialize per user so two requests cannot both pick the active profile.
    await db.execute(select(User.id).where(User.id == user_id).with_for_update())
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
    await db.commit()
    return profile


async def has_selfie_consent(db: AsyncSession, user_id: uuid.UUID) -> bool:
    result = await db.execute(select(SelfieConsent.user_id).where(SelfieConsent.user_id == user_id))
    return result.scalar_one_or_none() is not None


async def agree_to_selfie(db: AsyncSession, user_id: uuid.UUID) -> None:
    """Record the one-time Selfie Check consent. Idempotent. Commits."""
    await db.execute(insert(SelfieConsent).values(user_id=user_id).on_conflict_do_nothing())
    await db.commit()
