"""The 12 Seasons and their names, from the Season table (the one place they live)."""

from fastapi import APIRouter
from pydantic import BaseModel

from celestigin.http.profile_out import SeasonName, season_name
from celestigin.profile import SEASON_TABLE

router = APIRouter(prefix="/api/seasons", tags=["seasons"])


class SeasonList(BaseModel):
    seasons: list[SeasonName]


@router.get("")
def seasons() -> SeasonList:
    """Every Season with its English and Vietnamese name, in Season table order."""
    return SeasonList(seasons=[season_name(entry) for entry in SEASON_TABLE.values()])
