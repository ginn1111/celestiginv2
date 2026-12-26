"""What the profile routes send back: the shared response models and the builders for them."""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from celestigin.db.models import SeasonProfile
from celestigin.http.deps import DbSession
from celestigin.profile import (
    AxisPositions,
    ColorSample,
    Feature,
    GoldSilver,
    QuizAnswers,
    Season,
    SeasonEntry,
    SelfieInput,
    Skipped,
    SliderBreakdown,
    build_sliders,
    is_confirmed,
    latest_gold_silver,
    latest_suggestion_entry,
    season_entry,
    skipped_features,
    usable_sample,
)


class Swatch(BaseModel):
    name: str
    hex: str


class SeasonName(BaseModel):
    season: Season
    name_en: str
    name_vi: str


class SelfieExtras(BaseModel):
    """What only a selfie Suggestion has: the Color Sample, what scoring left out of it, and the
    user's gold-or-silver answer."""

    # The Color Sample as sent, and the part of it that was scored (skin, plus the hair and eyes
    # that were natural or that the user chose to include).
    sample: ColorSample
    used: ColorSample
    skipped: list[Skipped]
    # Features the user overruled a skip for ("It's natural, use it").
    included: list[Feature]
    gold_silver: GoldSilver | None


class Breakdown(BaseModel):
    """How the profile's Suggestion was reached; stored data only, so it never changes later."""

    sliders: list[SliderBreakdown]
    # Whether the user pressed "Looks right" for this Suggestion.
    looks_right: bool
    selfie: SelfieExtras | None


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
    breakdown: Breakdown


class Saved(BaseModel):
    status: Literal["saved"] = "saved"
    profile: ProfileOut


class NeedsChoice(BaseModel):
    """Two Seasons are too close to call. Nothing is saved; send the input again with a
    `season` (the quiz or selfie `pick` route) to choose."""

    status: Literal["needs_choice"] = "needs_choice"
    candidates: list[SeasonName]
    axes: AxisPositions


class ActiveProfile(BaseModel):
    profile: ProfileOut | None


class QuizPick(BaseModel):
    answers: QuizAnswers
    season: Season


def season_name(entry: SeasonEntry) -> SeasonName:
    return SeasonName(season=entry.season, name_en=entry.name_en, name_vi=entry.name_vi)


async def profile_out(db: DbSession, row: SeasonProfile) -> ProfileOut:
    entry = season_entry(row.season)
    axes = AxisPositions(**row.axes)
    suggested = Season(row.suggested_season)
    confirmed = False
    gold_silver: GoldSilver | None = None
    # The profile's own Suggestion, so another profile for the same Season never leaks in.
    history = await latest_suggestion_entry(db, row.id)
    if history is not None:
        confirmed = await is_confirmed(db, history)
        gold_silver = await latest_gold_silver(db, history)
    selfie: SelfieExtras | None = None
    if row.suggestion_input["kind"] == "selfie":
        stored = SelfieInput(
            sample=ColorSample(**row.suggestion_input["sample"]),
            include=tuple(row.suggestion_input.get("include", ())),
        )
        selfie = SelfieExtras(
            sample=stored.sample,
            used=usable_sample(stored.sample, stored.include),
            skipped=skipped_features(stored.sample, stored.include),
            included=list(stored.include),
            gold_silver=gold_silver,
        )
    return ProfileOut(
        id=row.id,
        season=entry.season,
        name_en=entry.name_en,
        name_vi=entry.name_vi,
        found_by=row.found_by,  # pyright: ignore[reportArgumentType]  # DB check constraint
        suggested_season=suggested,
        suggested_by=row.suggestion_input["kind"],
        nickname=row.nickname,
        is_active=row.is_active,
        last_used_at=row.last_used_at,
        axes=axes,
        palette=[Swatch(name=c.name, hex=c.hex) for c in entry.palette],
        avoid=[Swatch(name=c.name, hex=c.hex) for c in entry.avoid],
        breakdown=Breakdown(
            sliders=build_sliders(axes, suggested, row.suggestion_input, gold_silver),
            looks_right=confirmed,
            selfie=selfie,
        ),
    )
