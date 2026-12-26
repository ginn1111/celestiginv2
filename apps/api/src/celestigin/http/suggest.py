"""The Suggestion flow both the Quiz and the Selfie Check follow: score through
``effective_profile``, save one clear Season, or return a two-Season choice unsaved."""

import uuid

from fastapi import HTTPException

from celestigin.http.deps import DbSession
from celestigin.http.profile_out import NeedsChoice, Saved, profile_out, season_name
from celestigin.profile import (
    AxisPositions,
    NeedsSeasonChoice,
    ProfileState,
    Season,
    activate_suggestion,
    effective_profile,
    record_suggestion,
    season_entry,
)


async def submit(db: DbSession, user_id: uuid.UUID, state: ProfileState) -> Saved | NeedsChoice:
    """One clear Season is saved at once and becomes the Active Profile; two within the tie margin
    are recorded in the history and returned unsaved."""
    result = effective_profile(state)
    if isinstance(result, NeedsSeasonChoice):
        await record_suggestion(
            db,
            user_id,
            source=state.source,
            suggestion_input=state.suggestion_input(),
            axes=result.axes,
            candidates=result.candidates,
        )
        await db.commit()
        return NeedsChoice(
            candidates=[season_name(season_entry(s)) for s in result.candidates],
            axes=result.axes,
        )
    return await _save(db, user_id, state, result.season, result.axes, event="suggestion")


async def pick(db: DbSession, user_id: uuid.UUID, state: ProfileState, season: Season) -> Saved:
    """Save one of the two tied Seasons. The input is scored again, so only a candidate of that
    Suggestion (or its single clear Season) is accepted."""
    suggestion = effective_profile(state)
    allowed = (
        suggestion.candidates if isinstance(suggestion, NeedsSeasonChoice) else (suggestion.season,)
    )
    if season not in allowed:
        raise HTTPException(status_code=422, detail="season is not a candidate of this input")
    chosen = effective_profile(state.model_copy(update={"picked_season": season}))
    assert not isinstance(chosen, NeedsSeasonChoice)  # a pick always resolves  # noqa: S101
    candidates = suggestion.candidates if isinstance(suggestion, NeedsSeasonChoice) else None
    return await _save(
        db,
        user_id,
        state,
        chosen.season,
        chosen.axes,
        event="pick" if candidates else "suggestion",
        candidates=candidates,
    )


async def _save(
    db: DbSession,
    user_id: uuid.UUID,
    state: ProfileState,
    season: Season,
    axes: AxisPositions,
    *,
    event: str,
    candidates: tuple[Season, Season] | None = None,
) -> Saved:
    row = await activate_suggestion(
        db,
        user_id,
        season=season,
        found_by=state.source,
        suggestion_input=state.suggestion_input(),
        axes=axes,
        event=event,
        candidates=candidates,
    )
    return Saved(profile=await profile_out(db, row))
