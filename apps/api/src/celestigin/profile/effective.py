"""``effective_profile``: the one function that turns what we know about a user into a Season."""

from pydantic import BaseModel, ConfigDict

from celestigin.profile.axes import AxisPositions, NeedsSeasonChoice, suggest_season
from celestigin.profile.quiz import QuizAnswers, score_quiz
from celestigin.profile.season_table import Season


class ProfileState(BaseModel):
    """What we know. ``picked_season`` is the user's own choice (a tapped tie candidate or, later,
    an Override); it wins over scoring."""

    model_config = ConfigDict(frozen=True)

    quiz_answers: QuizAnswers
    picked_season: Season | None = None


class Profile(BaseModel):
    model_config = ConfigDict(frozen=True)

    season: Season
    axes: AxisPositions


def effective_profile(state: ProfileState) -> Profile | NeedsSeasonChoice:
    """Score the Quiz, detect a tie, and let a pick override the score."""
    axes = score_quiz(state.quiz_answers).axes
    if state.picked_season is not None:
        return Profile(season=state.picked_season, axes=axes)
    suggestion = suggest_season(axes)
    if isinstance(suggestion, NeedsSeasonChoice):
        return suggestion
    return Profile(season=suggestion.season, axes=axes)


__all__ = ["Profile", "ProfileState", "effective_profile"]
