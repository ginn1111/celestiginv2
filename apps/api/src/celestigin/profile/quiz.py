"""The Quiz: five questions scored onto the three axes.

Question ids and option ids are the API contract; the web side owns the wording (in both
languages) and sends the chosen option ids back. Weights live only here.
"""

from enum import StrEnum

from pydantic import BaseModel, ConfigDict

from celestigin.profile.axes import AxisName, AxisPositions


class Vein(StrEnum):
    BLUE_PURPLE = "blue_purple"
    GREEN = "green"
    MIXED = "mixed"


class Jewelry(StrEnum):
    SILVER = "silver"
    GOLD = "gold"
    BOTH = "both"


class Sun(StrEnum):
    BURNS = "burns"
    BURNS_THEN_TANS = "burns_then_tans"
    TANS = "tans"


class Depth(StrEnum):
    """How light or dark the hair and eyes are."""

    LIGHT = "light"
    MEDIUM = "medium"
    DARK = "dark"


class Contrast(StrEnum):
    """How strongly the hair and eyes stand out against the skin."""

    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class QuizAnswers(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    vein: Vein
    jewelry: Jewelry
    sun: Sun
    depth: Depth
    contrast: Contrast


class AnswerEffect(BaseModel):
    """One answer that moved a slider, so the result page can list why."""

    model_config = ConfigDict(frozen=True)

    question: str
    answer: str
    # Signed push on the axis, -1..1, before weighting.
    value: float


class QuizScore(BaseModel):
    model_config = ConfigDict(frozen=True)

    axes: AxisPositions
    # Answers with a nonzero push, per axis. An axis nobody pushed stays in the middle.
    effects: dict[AxisName, tuple[AnswerEffect, ...]]


# question -> axis -> (weight, {answer: signed push}). A position is the weighted mean of the
# pushes on its axis.
_Effects = dict[str, dict[AxisName, tuple[float, dict[str, float]]]]

_EFFECTS: _Effects = {
    "vein": {"undertone": (1.0, {"blue_purple": -1, "green": 1, "mixed": 0})},
    "jewelry": {"undertone": (1.0, {"silver": -1, "gold": 1, "both": 0})},
    "sun": {
        "undertone": (0.5, {"burns": -1, "burns_then_tans": 0, "tans": 1}),
        "value": (1.0, {"burns": -1, "burns_then_tans": 0, "tans": 1}),
    },
    "depth": {"value": (2.0, {"light": -1, "medium": 0, "dark": 1})},
    "contrast": {"chroma": (1.0, {"low": -1, "medium": 0, "high": 1})},
}

_AXES: tuple[AxisName, ...] = ("undertone", "value", "chroma")


def score_quiz(answers: QuizAnswers) -> QuizScore:
    """Deterministic: the same answers always give the same positions."""
    chosen = answers.model_dump(mode="json")
    positions: dict[AxisName, float] = {}
    effects: dict[AxisName, tuple[AnswerEffect, ...]] = {}
    for axis in _AXES:
        total = weights = 0.0
        moved: list[AnswerEffect] = []
        for question, per_axis in _EFFECTS.items():
            if axis not in per_axis:
                continue
            weight, pushes = per_axis[axis]
            push = pushes[chosen[question]]
            total += weight * push
            weights += weight
            if push:
                moved.append(AnswerEffect(question=question, answer=chosen[question], value=push))
        positions[axis] = total / weights
        effects[axis] = tuple(moved)
    return QuizScore(axes=AxisPositions(**positions), effects=effects)
