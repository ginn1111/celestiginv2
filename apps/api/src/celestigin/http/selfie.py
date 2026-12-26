"""Selfie Check routes. The photo never reaches the API (ADR 0001): the phone sends a Color
Sample only, and the API refuses to score one until the user has agreed."""

import uuid
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict

from celestigin.http.deps import CurrentUserId, DbSession
from celestigin.http.profiles import NeedsChoice, Saved, _profile_out, _season_name  # pyright: ignore[reportPrivateUsage]
from celestigin.profile import (
    AxisPositions,
    ColorSample,
    NeedsSeasonChoice,
    Season,
    activate_suggestion,
    agree_to_selfie,
    has_selfie_consent,
    record_suggestion,
    score_color_sample,
    season_entry,
    suggest_season,
)

router = APIRouter(prefix="/api/profiles/selfie", tags=["selfie"])


class Consent(BaseModel):
    agreed: bool


class SelfiePick(BaseModel):
    model_config = ConfigDict(extra="forbid")

    sample: ColorSample
    season: Season


async def _require_consent(db: DbSession, user_id: uuid.UUID) -> None:
    if not await has_selfie_consent(db, user_id):
        raise HTTPException(status_code=403, detail="selfie consent required")


def _input(sample: ColorSample) -> dict[str, Any]:
    return {"kind": "selfie", "sample": sample.model_dump(mode="json")}


async def _save(
    db: DbSession,
    user_id: uuid.UUID,
    sample: ColorSample,
    season: Season,
    axes: AxisPositions,
    *,
    event: str,
    candidates: tuple[Season, Season] | None = None,
) -> Saved:
    # The history entry and the profile change commit together (activate_suggestion commits).
    await record_suggestion(
        db,
        user_id,
        event=event,
        source="selfie",
        suggestion_input=_input(sample),
        axes=axes,
        season=season,
        candidates=candidates,
    )
    row = await activate_suggestion(
        db,
        user_id,
        season=season,
        found_by="selfie",
        suggestion_input=_input(sample),
        axes=axes,
    )
    return Saved(profile=await _profile_out(db, row))


@router.get("/consent")
async def get_consent(user_id: CurrentUserId, db: DbSession) -> Consent:
    return Consent(agreed=await has_selfie_consent(db, user_id))


@router.post("/consent")
async def give_consent(user_id: CurrentUserId, db: DbSession) -> Consent:
    """Record that the user agreed to the Selfie Check. Idempotent."""
    await agree_to_selfie(db, user_id)
    return Consent(agreed=True)


@router.post("")
async def submit_color_sample(
    sample: ColorSample, user_id: CurrentUserId, db: DbSession
) -> Saved | NeedsChoice:
    """Score a Color Sample. One clear Season is saved at once and becomes the Active Profile;
    two within the tie margin are returned unsaved. 403 until the user has consented."""
    await _require_consent(db, user_id)
    result = suggest_season(score_color_sample(sample))
    if isinstance(result, NeedsSeasonChoice):
        await record_suggestion(
            db,
            user_id,
            source="selfie",
            suggestion_input=_input(sample),
            axes=result.axes,
            candidates=result.candidates,
        )
        await db.commit()
        return NeedsChoice(
            candidates=[_season_name(season_entry(s)) for s in result.candidates],
            axes=result.axes,
        )
    return await _save(db, user_id, sample, result.season, result.axes, event="suggestion")


@router.post("/pick")
async def pick_selfie_candidate(pick: SelfiePick, user_id: CurrentUserId, db: DbSession) -> Saved:
    """Save one of the two tied Seasons. The sample is scored again, so only a candidate of that
    Suggestion (or its single clear Season) is accepted."""
    await _require_consent(db, user_id)
    result = suggest_season(score_color_sample(pick.sample))
    allowed = result.candidates if isinstance(result, NeedsSeasonChoice) else (result.season,)
    if pick.season not in allowed:
        raise HTTPException(status_code=422, detail="season is not a candidate of this sample")
    candidates = result.candidates if isinstance(result, NeedsSeasonChoice) else None
    return await _save(
        db,
        user_id,
        pick.sample,
        pick.season,
        result.axes,
        event="pick" if candidates else "suggestion",
        candidates=candidates,
    )
