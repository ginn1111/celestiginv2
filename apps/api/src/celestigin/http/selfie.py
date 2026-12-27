"""Selfie Check routes. The photo never reaches the API (ADR 0001): the phone sends a Color
Sample only, and the API refuses to score one until the user has agreed."""

import uuid

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from celestigin.http.deps import CurrentUserId, DbSession
from celestigin.http.profile_out import NeedsChoice, Saved
from celestigin.http.suggest import pick as pick_candidate
from celestigin.http.suggest import submit
from celestigin.profile import (
    ColorSample,
    Feature,
    ProfileState,
    Season,
    SelfieInput,
    agree_to_selfie,
    has_selfie_consent,
)

router = APIRouter(prefix="/api/profiles/selfie", tags=["selfie"])


class Consent(BaseModel):
    agreed: bool


class SelfieSample(ColorSample):
    """A Color Sample, plus the hair or eyes the user says are natural although they look dyed."""

    include: tuple[Feature, ...] = ()


class SelfiePick(SelfieInput):
    season: Season


async def _require_consent(db: DbSession, user_id: uuid.UUID) -> None:
    if not await has_selfie_consent(db, user_id):
        raise HTTPException(status_code=403, detail="selfie consent required")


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
    body: SelfieSample, user_id: CurrentUserId, db: DbSession
) -> Saved | NeedsChoice:
    """Score a Color Sample. One clear Season is saved at once and becomes the Active Profile;
    two within the tie margin are returned unsaved. Unnatural hair or eyes are left out of the
    score (see `include`). 403 until the user has consented."""
    await _require_consent(db, user_id)
    sample = ColorSample(skin=body.skin, hair=body.hair, eyes=body.eyes)
    return await submit(
        db, user_id, ProfileState(selfie=SelfieInput(sample=sample, include=body.include))
    )


@router.post("/pick")
async def pick_selfie_candidate(pick: SelfiePick, user_id: CurrentUserId, db: DbSession) -> Saved:
    """Save one of the two tied Seasons. The sample is scored again, so only a candidate of that
    Suggestion (or its single clear Season) is accepted."""
    await _require_consent(db, user_id)
    selfie = SelfieInput(sample=pick.sample, include=pick.include)
    return await pick_candidate(db, user_id, ProfileState(selfie=selfie), pick.season)
