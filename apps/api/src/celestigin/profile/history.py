"""The Suggestion history: an append-only log per user.

Rows are only ever inserted (a database trigger rejects UPDATE). Something that happens later,
such as a "Looks right" confirmation, is a new row that points at the entry it concerns.

Events:
- ``suggestion``: a Suggestion with its input and axes; ``season`` is the Season kept, or null when
  two Seasons were too close and ``candidates`` holds both.
- ``pick``: the candidate the user chose from a two-Season choice (part of the Suggestion, not an
  Override); ``season`` is the pick, ``candidates`` the pair.
- ``override``: the user changed a profile's Season; ``season`` is the Season kept and ``payload``
  has the Season it was before (``from``).
- ``looks_right``: the user confirmed; ``ref_id`` is the entry confirmed.
- ``gold_silver_answer``: the user's answer to the gold-or-silver check (#15); ``payload`` holds it.

``profile_id`` ties a ``suggestion``, ``pick`` or ``override`` entry to the Season Profile it
produced or changed. It has no foreign key: history outlives a deleted profile. A profile's own
Suggestion is its newest ``suggestion``/``pick`` entry.

``source`` is ``quiz`` or ``selfie``; ``suggestion_input`` is ``{"kind": "quiz", "answers": ...}``
or ``{"kind": "selfie", "sample": ...}``, the same shape as on the profile.
"""

import uuid
from typing import Any, Literal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from celestigin.db.models import SuggestionHistory
from celestigin.profile.axes import AxisPositions
from celestigin.profile.season_table import Season

GoldSilver = Literal["gold", "silver"]


async def record_suggestion(
    db: AsyncSession,
    user_id: uuid.UUID,
    *,
    event: str = "suggestion",
    source: str,
    suggestion_input: dict[str, Any],
    axes: AxisPositions,
    season: Season | None = None,
    candidates: tuple[Season, Season] | None = None,
    profile_id: uuid.UUID | None = None,
) -> SuggestionHistory:
    """Append a ``suggestion`` or ``pick`` entry. Flushes, does not commit: the caller commits it
    together with the profile change."""
    entry = SuggestionHistory(
        user_id=user_id,
        profile_id=profile_id,
        event=event,
        source=source,
        suggestion_input=suggestion_input,
        axes=axes.model_dump(),
        season=None if season is None else season.value,
        candidates=None if candidates is None else [c.value for c in candidates],
    )
    db.add(entry)
    await db.flush()
    return entry


async def record_override(
    db: AsyncSession, user_id: uuid.UUID, profile_id: uuid.UUID, *, was: Season, kept: Season
) -> None:
    """Append an ``override`` entry for the Season the user kept. Flushes, does not commit."""
    db.add(
        SuggestionHistory(
            user_id=user_id,
            profile_id=profile_id,
            event="override",
            season=kept.value,
            payload={"from": was.value},
        )
    )
    await db.flush()


async def latest_suggestion_entry(
    db: AsyncSession, profile_id: uuid.UUID
) -> SuggestionHistory | None:
    """The profile's own Suggestion: its newest ``suggestion``/``pick`` entry."""
    result = await db.execute(
        select(SuggestionHistory)
        .where(
            SuggestionHistory.profile_id == profile_id,
            SuggestionHistory.event.in_(("suggestion", "pick")),
        )
        .order_by(SuggestionHistory.seq.desc())
        .limit(1)
    )
    return result.scalar_one_or_none()


async def is_confirmed(db: AsyncSession, entry: SuggestionHistory) -> bool:
    result = await db.execute(
        select(SuggestionHistory.id)
        .where(SuggestionHistory.event == "looks_right", SuggestionHistory.ref_id == entry.id)
        .limit(1)
    )
    return result.first() is not None


async def record_looks_right(db: AsyncSession, entry: SuggestionHistory) -> None:
    """Append a confirmation of ``entry`` (once). Commits."""
    if not await is_confirmed(db, entry):
        db.add(SuggestionHistory(user_id=entry.user_id, event="looks_right", ref_id=entry.id))
    await db.commit()


async def latest_gold_silver(db: AsyncSession, entry: SuggestionHistory) -> GoldSilver | None:
    """The user's newest gold-or-silver answer for ``entry``, or None."""
    result = await db.execute(
        select(SuggestionHistory.payload)
        .where(
            SuggestionHistory.event == "gold_silver_answer", SuggestionHistory.ref_id == entry.id
        )
        .order_by(SuggestionHistory.seq.desc())
        .limit(1)
    )
    payload = result.scalar_one_or_none()
    return None if payload is None else payload["answer"]


async def record_gold_silver(
    db: AsyncSession, entry: SuggestionHistory, answer: GoldSilver
) -> None:
    """Append the answer for ``entry`` unless it is already the newest. Commits. It never changes
    the Season; it only drives the Breakdown's close-call line."""
    if await latest_gold_silver(db, entry) != answer:
        db.add(
            SuggestionHistory(
                user_id=entry.user_id,
                event="gold_silver_answer",
                ref_id=entry.id,
                payload={"answer": answer},
            )
        )
    await db.commit()
