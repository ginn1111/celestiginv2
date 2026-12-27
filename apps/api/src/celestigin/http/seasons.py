"""The 12 Seasons and their names, from the Season table (the one place they live)."""

from fastapi import APIRouter
from pydantic import BaseModel

from celestigin.http.profile_out import SeasonName, season_name
from celestigin.profile import SEASON_TABLE

router = APIRouter(prefix="/api/seasons", tags=["seasons"])


class SeasonListEntry(SeasonName):
    """A Season with its names and its key color: the first color of its Palette."""

    key_hex: str


class SeasonList(BaseModel):
    seasons: list[SeasonListEntry]


@router.get("")
def seasons() -> SeasonList:
    """Every Season with its English and Vietnamese name and key color, in Season table order."""
    return SeasonList(
        seasons=[
            SeasonListEntry(**season_name(entry).model_dump(), key_hex=entry.palette[0].hex)
            for entry in SEASON_TABLE.values()
        ]
    )
