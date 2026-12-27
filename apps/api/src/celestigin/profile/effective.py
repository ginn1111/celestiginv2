"""``effective_profile``: the one function that turns what we know about a user into a Season."""

from typing import Any, Literal, Self

from pydantic import BaseModel, ConfigDict, model_validator

from celestigin.profile.axes import AxisPositions, NeedsSeasonChoice, suggest_season
from celestigin.profile.color_sample import score_color_sample
from celestigin.profile.natural import SelfieInput, usable_sample
from celestigin.profile.quiz import QuizAnswers, score_quiz
from celestigin.profile.season_table import Season


class ProfileState(BaseModel):
    """What we know: the Quiz answers or a selfie's Color Sample (exactly one). ``picked_season``
    is the user's own choice (a tapped tie candidate); it wins over scoring."""

    model_config = ConfigDict(frozen=True)

    quiz_answers: QuizAnswers | None = None
    selfie: SelfieInput | None = None
    picked_season: Season | None = None

    @model_validator(mode="after")
    def _one_input(self) -> Self:
        if (self.quiz_answers is None) == (self.selfie is None):
            raise ValueError("give either quiz_answers or selfie")
        return self

    @property
    def source(self) -> Literal["quiz", "selfie"]:
        return "quiz" if self.quiz_answers is not None else "selfie"

    def suggestion_input(self) -> dict[str, Any]:
        """The input as stored on a profile and in the history. A selfie keeps the sample as sent;
        which of it counts is derived from it and ``include`` (``profile.natural``)."""
        if self.quiz_answers is not None:
            return {"kind": "quiz", "answers": self.quiz_answers.model_dump(mode="json")}
        assert self.selfie is not None  # noqa: S101  # _one_input
        stored: dict[str, Any] = {
            "kind": "selfie",
            "sample": self.selfie.sample.model_dump(mode="json"),
        }
        if self.selfie.include:
            stored["include"] = sorted(set(self.selfie.include))
        return stored


class Profile(BaseModel):
    model_config = ConfigDict(frozen=True)

    season: Season
    axes: AxisPositions


def _axes(state: ProfileState) -> AxisPositions:
    if state.quiz_answers is not None:
        return score_quiz(state.quiz_answers).axes
    assert state.selfie is not None  # noqa: S101  # ProfileState._one_input
    return score_color_sample(usable_sample(state.selfie.sample, state.selfie.include))


def effective_profile(state: ProfileState) -> Profile | NeedsSeasonChoice:
    """Score the Quiz or Color Sample, detect a tie, and let a pick override the score."""
    axes = _axes(state)
    if state.picked_season is not None:
        return Profile(season=state.picked_season, axes=axes)
    suggestion = suggest_season(axes)
    if isinstance(suggestion, NeedsSeasonChoice):
        return suggestion
    return Profile(season=suggestion.season, axes=axes)


__all__ = ["Profile", "ProfileState", "effective_profile"]
