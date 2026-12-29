"""Run from apps/api with uv run ../../scripts/quiz-preview.py to refresh the demo."""

import json
from itertools import product
from pathlib import Path

from celestigin.profile.axes import NeedsSeasonChoice
from celestigin.profile.effective import ProfileState, effective_profile
from celestigin.profile.quiz import QuizAnswers
from celestigin.profile.season_table import SEASON_TABLE

fields = QuizAnswers.model_fields
results = {}
for values in product(*(field.annotation for field in fields.values())):
    answers = QuizAnswers.model_validate(dict(zip(fields, values, strict=True)))
    result = effective_profile(ProfileState(quiz_answers=answers))
    results["/".join(values)] = (
        result.candidates if isinstance(result, NeedsSeasonChoice) else [result.season]
    )

palettes = {
    season: {
        "name": entry.name_en,
        "colors": [{"name": c.name, "hex": c.hex} for c in entry.palette],
    }
    for season, entry in SEASON_TABLE.items()
}
target = Path(__file__).resolve().parents[1] / "apps/web/app/prototype/quiz/preview.json"
target.write_text(
    json.dumps({"results": results, "palettes": palettes}, indent=2, ensure_ascii=False) + "\n"
)
