"""Season Profile routes: the Quiz, picking between two tied Seasons, and the Active Profile."""

import uuid
from datetime import datetime
from typing import Any, Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from celestigin.db.models import SeasonProfile
from celestigin.http.deps import CurrentUserId, DbSession
from celestigin.profile import (
    AxisPositions,
    NeedsSeasonChoice,
    ProfileState,
    QuizAnswers,
    Season,
    SeasonEntry,
    SliderBreakdown,
    activate_suggestion,
    build_sliders,
    effective_profile,
    get_active_profile,
    is_confirmed,
    latest_suggestion_entry,
    record_looks_right,
    record_suggestion,
    season_entry,
)

router = APIRouter(prefix="/api/profiles", tags=["profiles"])


class Swatch(BaseModel):
    name: str
    hex: str


class SeasonName(BaseModel):
    season: Season
    name_en: str
    name_vi: str


class Breakdown(BaseModel):
    """How the profile's Suggestion was reached; stored data only, so it never changes later."""

    sliders: list[SliderBreakdown]
    # Whether the user pressed "Looks right" for this Suggestion.
    looks_right: bool


class ProfileOut(BaseModel):
    id: uuid.UUID
    season: Season
    name_en: str
    name_vi: str
    found_by: Literal["quiz", "selfie", "override"]
    suggested_season: Season
    nickname: str | None
    is_active: bool
    last_used_at: datetime
    axes: AxisPositions
    palette: list[Swatch]
    avoid: list[Swatch]
    breakdown: Breakdown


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


async def _profile_out(db: DbSession, row: SeasonProfile) -> ProfileOut:
    entry = season_entry(row.season)
    axes = AxisPositions(**row.axes)
    suggested = Season(row.suggested_season)
    confirmed = False
    history = await latest_suggestion_entry(db, row.user_id, row.suggested_season)
    if history is not None:
        confirmed = await is_confirmed(db, history)
    return ProfileOut(
        id=row.id,
        season=entry.season,
        name_en=entry.name_en,
        name_vi=entry.name_vi,
        found_by=row.found_by,  # pyright: ignore[reportArgumentType]  # DB check constraint
        suggested_season=suggested,
        nickname=row.nickname,
        is_active=row.is_active,
        last_used_at=row.last_used_at,
        axes=axes,
        palette=[Swatch(name=c.name, hex=c.hex) for c in entry.palette],
        avoid=[Swatch(name=c.name, hex=c.hex) for c in entry.avoid],
        breakdown=Breakdown(
            sliders=build_sliders(axes, suggested, row.suggestion_input), looks_right=confirmed
        ),
    )


def _quiz_input(answers: QuizAnswers) -> dict[str, Any]:
    return {"kind": "quiz", "answers": answers.model_dump(mode="json")}


async def _save_quiz(
    db: DbSession,
    user_id: uuid.UUID,
    answers: QuizAnswers,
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
        source="quiz",
        suggestion_input=_quiz_input(answers),
        axes=axes,
        season=season,
        candidates=candidates,
    )
    row = await activate_suggestion(
        db,
        user_id,
        season=season,
        found_by="quiz",
        suggestion_input=_quiz_input(answers),
        axes=axes,
    )
    return Saved(profile=await _profile_out(db, row))


@router.get("/active")
async def active_profile(user_id: CurrentUserId, db: DbSession) -> ActiveProfile:
    """The user's Active Profile, or `profile: null` when they have none (show the start screen)."""
    row = await get_active_profile(db, user_id)
    return ActiveProfile(profile=None if row is None else await _profile_out(db, row))


@router.post("/quiz")
async def submit_quiz(
    answers: QuizAnswers, user_id: CurrentUserId, db: DbSession
) -> Saved | NeedsChoice:
    """Score the Quiz. One clear Season is saved at once and becomes the Active Profile; two
    within the tie margin are returned unsaved."""
    result = effective_profile(ProfileState(quiz_answers=answers))
    if isinstance(result, NeedsSeasonChoice):
        await record_suggestion(
            db,
            user_id,
            source="quiz",
            suggestion_input=_quiz_input(answers),
            axes=result.axes,
            candidates=result.candidates,
        )
        await db.commit()
        return NeedsChoice(
            candidates=[_season_name(season_entry(s)) for s in result.candidates],
            axes=result.axes,
        )
    return await _save_quiz(db, user_id, answers, result.season, result.axes, event="suggestion")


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
    candidates = suggestion.candidates if isinstance(suggestion, NeedsSeasonChoice) else None
    return await _save_quiz(
        db,
        user_id,
        pick.answers,
        chosen.season,
        chosen.axes,
        event="pick" if candidates else "suggestion",
        candidates=candidates,
    )


@router.post("/active/looks-right")
async def looks_right(user_id: CurrentUserId, db: DbSession) -> Saved:
    """Record that the Active Profile's Suggestion looks right (once). Returns the profile."""
    row = await get_active_profile(db, user_id)
    if row is None:
        raise HTTPException(status_code=404, detail="no active profile")
    entry = await latest_suggestion_entry(db, user_id, row.suggested_season)
    if entry is None:
        raise HTTPException(status_code=404, detail="no Suggestion to confirm")
    await record_looks_right(db, entry)
    return Saved(profile=await _profile_out(db, row))
