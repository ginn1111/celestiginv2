"""Season Profile routes: the Quiz, picking between two tied Seasons, and the Active Profile."""

import uuid
from typing import Annotated

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, StringConstraints

from celestigin.http.deps import CurrentUserId, DbSession
from celestigin.http.profile_out import (
    ActiveProfile,
    NeedsChoice,
    ProfileOut,
    QuizPick,
    Saved,
    profile_out,
)
from celestigin.http.suggest import pick as pick_candidate
from celestigin.http.suggest import submit
from celestigin.profile import (
    GoldSilver,
    ProfileNotFoundError,
    ProfileState,
    QuizAnswers,
    Season,
    delete_profile,
    get_active_profile,
    latest_suggestion_entry,
    list_profiles,
    override_season,
    record_gold_silver,
    record_looks_right,
    set_nickname,
    switch_profile,
)

router = APIRouter(prefix="/api/profiles", tags=["profiles"])


def _quiz_state(answers: QuizAnswers) -> ProfileState:
    return ProfileState(quiz_answers=answers)


@router.get("/active")
async def active_profile(user_id: CurrentUserId, db: DbSession) -> ActiveProfile:
    """The user's Active Profile, or `profile: null` when they have none (show the start screen)."""
    row = await get_active_profile(db, user_id)
    return ActiveProfile(profile=None if row is None else await profile_out(db, row))


@router.post("/quiz")
async def submit_quiz(
    answers: QuizAnswers, user_id: CurrentUserId, db: DbSession
) -> Saved | NeedsChoice:
    """Score the Quiz. One clear Season is saved at once and becomes the Active Profile; two
    within the tie margin are returned unsaved."""
    return await submit(db, user_id, _quiz_state(answers))


@router.post("/quiz/pick")
async def pick_quiz_candidate(pick: QuizPick, user_id: CurrentUserId, db: DbSession) -> Saved:
    """Save one of the two tied Seasons. The answers are scored again, so only a candidate of
    that Suggestion (or its single clear Season) is accepted."""
    return await pick_candidate(db, user_id, _quiz_state(pick.answers), pick.season)


@router.post("/active/looks-right")
async def looks_right(user_id: CurrentUserId, db: DbSession) -> Saved:
    """Record that the Active Profile's Suggestion looks right (once). Returns the profile."""
    row = await get_active_profile(db, user_id)
    if row is None:
        raise HTTPException(status_code=404, detail="no active profile")
    entry = await latest_suggestion_entry(db, row.id)
    if entry is None:
        raise HTTPException(status_code=404, detail="no Suggestion to confirm")
    await record_looks_right(db, entry)
    return Saved(profile=await profile_out(db, row))


class GoldSilverBody(BaseModel):
    answer: GoldSilver


@router.post("/active/gold-silver")
async def gold_silver(body: GoldSilverBody, user_id: CurrentUserId, db: DbSession) -> Saved:
    """Record which of gold or silver looks clearer against the user's skin swatch. Only for a
    selfie Suggestion. It never changes the Season; a disagreeing answer adds a close-call line."""
    row = await get_active_profile(db, user_id)
    if row is None:
        raise HTTPException(status_code=404, detail="no active profile")
    if row.suggestion_input["kind"] != "selfie":
        raise HTTPException(status_code=409, detail="the Suggestion did not come from a selfie")
    entry = await latest_suggestion_entry(db, row.id)
    if entry is None:
        raise HTTPException(status_code=404, detail="no Suggestion to answer")
    await record_gold_silver(db, entry, body.answer)
    return Saved(profile=await profile_out(db, row))


class ProfileList(BaseModel):
    profiles: list[ProfileOut]


class OverrideBody(BaseModel):
    season: Season


class NicknameBody(BaseModel):
    # Blank clears the nickname.
    nickname: Annotated[str, StringConstraints(strip_whitespace=True, max_length=60)]


def _not_found() -> HTTPException:
    return HTTPException(status_code=404, detail="profile not found")


@router.get("")
async def profiles(user_id: CurrentUserId, db: DbSession) -> ProfileList:
    """All of the user's Season Profiles, for the switcher."""
    return ProfileList(
        profiles=[await profile_out(db, r) for r in await list_profiles(db, user_id)]
    )


@router.post("/{profile_id}/activate")
async def activate_profile(profile_id: uuid.UUID, user_id: CurrentUserId, db: DbSession) -> Saved:
    """Make a profile the Active Profile."""
    try:
        return Saved(profile=await profile_out(db, await switch_profile(db, user_id, profile_id)))
    except ProfileNotFoundError:
        raise _not_found() from None


@router.post("/{profile_id}/override")
async def override_profile(
    profile_id: uuid.UUID, body: OverrideBody, user_id: CurrentUserId, db: DbSession
) -> Saved:
    """Change a profile's Season. The response is the resulting Active Profile: the edited one, or
    the user's existing profile for that Season (the edited one is then left untouched)."""
    try:
        return Saved(
            profile=await profile_out(
                db, await override_season(db, user_id, profile_id, body.season)
            )
        )
    except ProfileNotFoundError:
        raise _not_found() from None


@router.patch("/{profile_id}")
async def rename_profile(
    profile_id: uuid.UUID, body: NicknameBody, user_id: CurrentUserId, db: DbSession
) -> Saved:
    """Set or edit the optional nickname."""
    try:
        row = await set_nickname(db, user_id, profile_id, body.nickname or None)
        return Saved(profile=await profile_out(db, row))
    except ProfileNotFoundError:
        raise _not_found() from None


@router.delete("/{profile_id}")
async def remove_profile(
    profile_id: uuid.UUID, user_id: CurrentUserId, db: DbSession
) -> ActiveProfile:
    """Delete a profile. The response is the Active Profile afterwards (null: back to the start)."""
    try:
        row = await delete_profile(db, user_id, profile_id)
    except ProfileNotFoundError:
        raise _not_found() from None
    return ActiveProfile(profile=None if row is None else await profile_out(db, row))
