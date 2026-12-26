"""Season Profile routes: the Quiz, picking between two tied Seasons, and the Active Profile."""

import uuid
from datetime import datetime
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, StringConstraints

from celestigin.db.models import SeasonProfile
from celestigin.http.deps import CurrentUserId, DbSession
from celestigin.profile import (
    AxisPositions,
    NeedsSeasonChoice,
    ProfileNotFoundError,
    ProfileState,
    QuizAnswers,
    Season,
    SeasonEntry,
    activate_suggestion,
    delete_profile,
    effective_profile,
    get_active_profile,
    list_profiles,
    override_season,
    season_entry,
    set_nickname,
    switch_profile,
)

router = APIRouter(prefix="/api/profiles", tags=["profiles"])


class Swatch(BaseModel):
    name: str
    hex: str


class SeasonName(BaseModel):
    season: Season
    name_en: str
    name_vi: str


class ProfileOut(BaseModel):
    id: uuid.UUID
    season: Season
    name_en: str
    name_vi: str
    found_by: Literal["quiz", "selfie", "override"]
    suggested_season: Season
    # What produced the stored Suggestion (it stays "quiz"/"selfie" after an Override).
    suggested_by: Literal["quiz", "selfie"]
    nickname: str | None
    is_active: bool
    last_used_at: datetime
    axes: AxisPositions
    palette: list[Swatch]
    avoid: list[Swatch]


class Saved(BaseModel):
    status: Literal["saved"] = "saved"
    profile: ProfileOut


class NeedsChoice(BaseModel):
    """Two Seasons are too close to call. Nothing is saved; send `QuizPick` to choose."""

    status: Literal["needs_choice"] = "needs_choice"
    candidates: list[SeasonName]
    axes: AxisPositions


class QuizPick(BaseModel):
    answers: QuizAnswers
    season: Season


class ActiveProfile(BaseModel):
    profile: ProfileOut | None


def _season_name(entry: SeasonEntry) -> SeasonName:
    return SeasonName(season=entry.season, name_en=entry.name_en, name_vi=entry.name_vi)


def _profile_out(row: SeasonProfile) -> ProfileOut:
    entry = season_entry(row.season)
    return ProfileOut(
        id=row.id,
        season=entry.season,
        name_en=entry.name_en,
        name_vi=entry.name_vi,
        found_by=row.found_by,  # pyright: ignore[reportArgumentType]  # DB check constraint
        suggested_season=Season(row.suggested_season),
        suggested_by=row.suggestion_input["kind"],
        nickname=row.nickname,
        is_active=row.is_active,
        last_used_at=row.last_used_at,
        axes=AxisPositions(**row.axes),
        palette=[Swatch(name=c.name, hex=c.hex) for c in entry.palette],
        avoid=[Swatch(name=c.name, hex=c.hex) for c in entry.avoid],
    )


async def _save_quiz(
    db: DbSession, user_id: uuid.UUID, answers: QuizAnswers, season: Season, axes: AxisPositions
) -> Saved:
    row = await activate_suggestion(
        db,
        user_id,
        season=season,
        found_by="quiz",
        suggestion_input={"kind": "quiz", "answers": answers.model_dump(mode="json")},
        axes=axes,
    )
    return Saved(profile=_profile_out(row))


@router.get("/active")
async def active_profile(user_id: CurrentUserId, db: DbSession) -> ActiveProfile:
    """The user's Active Profile, or `profile: null` when they have none (show the start screen)."""
    row = await get_active_profile(db, user_id)
    return ActiveProfile(profile=None if row is None else _profile_out(row))


@router.post("/quiz")
async def submit_quiz(
    answers: QuizAnswers, user_id: CurrentUserId, db: DbSession
) -> Saved | NeedsChoice:
    """Score the Quiz. One clear Season is saved at once and becomes the Active Profile; two
    within the tie margin are returned unsaved."""
    result = effective_profile(ProfileState(quiz_answers=answers))
    if isinstance(result, NeedsSeasonChoice):
        return NeedsChoice(
            candidates=[_season_name(season_entry(s)) for s in result.candidates],
            axes=result.axes,
        )
    return await _save_quiz(db, user_id, answers, result.season, result.axes)


@router.post("/quiz/pick")
async def pick_quiz_candidate(pick: QuizPick, user_id: CurrentUserId, db: DbSession) -> Saved:
    """Save one of the two tied Seasons. The answers are scored again, so only a candidate of
    that Suggestion (or its single clear Season) is accepted."""
    suggestion = effective_profile(ProfileState(quiz_answers=pick.answers))
    allowed = (
        suggestion.candidates if isinstance(suggestion, NeedsSeasonChoice) else (suggestion.season,)
    )
    if pick.season not in allowed:
        raise HTTPException(status_code=422, detail="season is not a candidate of these answers")
    chosen = effective_profile(ProfileState(quiz_answers=pick.answers, picked_season=pick.season))
    assert not isinstance(chosen, NeedsSeasonChoice)  # a pick always resolves  # noqa: S101
    return await _save_quiz(db, user_id, pick.answers, chosen.season, chosen.axes)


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
    return ProfileList(profiles=[_profile_out(r) for r in await list_profiles(db, user_id)])


@router.post("/{profile_id}/activate")
async def activate_profile(profile_id: uuid.UUID, user_id: CurrentUserId, db: DbSession) -> Saved:
    """Make a profile the Active Profile."""
    try:
        return Saved(profile=_profile_out(await switch_profile(db, user_id, profile_id)))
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
            profile=_profile_out(await override_season(db, user_id, profile_id, body.season))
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
        return Saved(profile=_profile_out(row))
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
    return ActiveProfile(profile=None if row is None else _profile_out(row))
