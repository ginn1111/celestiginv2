"""The Season table: Palette, Avoid List, names and slider readings for all 12 Seasons.

One versioned table in code (see ``docs/plans/2026-12-27-personal-color-design.md``). Every
color was cross-checked against 2-3 public sources and kept only when most of them agree on it;
agreement is CIEDE2000 in CIELAB (``coloraide``), never raw hex. Each color records which sources
agreed (``agreed_by``) and each Season lists its sources (URL plus access date), so a Vietnamese
color analyst can review it later. No image is copied from any source.

Bump ``TABLE_VERSION`` whenever a color, name or reading changes.
"""

from collections.abc import Mapping
from datetime import date
from enum import StrEnum
from typing import Literal

from coloraide import Color
from pydantic import BaseModel, ConfigDict, Field

TABLE_VERSION = "2026-12-27.1"

_ACCESSED = date(2026, 12, 27)
_HEX = r"^#[0-9A-F]{6}$"


class Season(StrEnum):
    """The 12 Seasons, identified by lowercase snake_case on both sides of the API."""

    LIGHT_SPRING = "light_spring"
    TRUE_SPRING = "true_spring"
    BRIGHT_SPRING = "bright_spring"
    LIGHT_SUMMER = "light_summer"
    TRUE_SUMMER = "true_summer"
    SOFT_SUMMER = "soft_summer"
    SOFT_AUTUMN = "soft_autumn"
    TRUE_AUTUMN = "true_autumn"
    DEEP_AUTUMN = "deep_autumn"
    DEEP_WINTER = "deep_winter"
    TRUE_WINTER = "true_winter"
    BRIGHT_WINTER = "bright_winter"


SourceId = Literal[
    "neobile",
    "fashiolabs",
    "colorpaletteanalysis",
    "colorme",
    "seasonpalette",
    "wavespeed",
    "paletadecolores",
]


class _Frozen(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class Bilingual(_Frozen):
    vi: str = Field(min_length=1)
    en: str = Field(min_length=1)


class PaletteColor(_Frozen):
    """A named color as ``#RRGGBB`` sRGB, and the sources that agreed it belongs."""

    name: str = Field(min_length=1)
    hex: str = Field(pattern=_HEX)
    agreed_by: tuple[SourceId, ...] = Field(min_length=2)

    def to_color(self) -> Color:
        return Color(self.hex)


class AxisReading(_Frozen):
    """One slider's plain-language reading at each end.

    ``low`` is the left end (cool, light, soft) and ``high`` the right (warm, deep, bright).
    """

    low: Bilingual
    high: Bilingual


class SliderReadings(_Frozen):
    undertone: AxisReading
    value: AxisReading
    chroma: AxisReading


class Source(_Frozen):
    id: SourceId
    url: str
    accessed: date
    supports: tuple[Literal["palette", "avoid", "name_vi"], ...]


class SeasonEntry(_Frozen):
    season: Season
    name_en: str
    name_vi: str
    name_vi_agreed_by: tuple[SourceId, ...] = Field(min_length=2)
    palette: tuple[PaletteColor, ...]
    avoid: tuple[PaletteColor, ...]
    readings: SliderReadings
    sources: tuple[Source, ...] = Field(min_length=2)


_READINGS = SliderReadings(
    undertone=AxisReading(
        low=Bilingual(
            vi="Da bạn thiên lạnh: hồng, đỏ hồng hoặc xanh nhẹ, và bạc hợp với bạn hơn vàng.",
            en="Your skin leans cool: pink, rosy or bluish, and silver flatters you over gold.",
        ),
        high=Bilingual(
            vi="Da bạn thiên ấm: vàng, đào hoặc ngả olive, và vàng hợp với bạn hơn bạc.",
            en="Your skin leans warm: golden, peachy or olive, and gold flatters you over silver.",
        ),
    ),
    value=AxisReading(
        low=Bilingual(
            vi="Tổng thể màu sắc của bạn sáng: da sáng, tóc và mắt nhạt màu.",
            en="Your overall coloring is light: fair skin with light hair and eyes.",
        ),
        high=Bilingual(
            vi="Tổng thể màu sắc của bạn đậm: da, tóc và mắt đậm màu.",
            en="Your overall coloring is deep: darker skin, hair and eyes.",
        ),
    ),
    chroma=AxisReading(
        low=Bilingual(
            vi="Màu sắc của bạn dịu: hòa quyện, hơi xám và ít tương phản gắt.",
            en="Your coloring is soft: blended and slightly greyed, with little sharp contrast.",
        ),
        high=Bilingual(
            vi="Màu sắc của bạn rực: trong và tươi, các nét trên gương mặt tương phản rõ.",
            en="Your coloring is bright: clear and vivid, with sharp contrast in your features.",
        ),
    ),
)

_VI_SOURCES: tuple[tuple[SourceId, str], ...] = (
    ("colorme", "https://colorme.vn/tools/personal-color"),
    ("seasonpalette", "https://seasonpalette.app/vi/bang-mau"),
    ("wavespeed", "https://wavespeed.ai/vi/free-tools/color-analysis"),
    ("paletadecolores", "https://paletadecolores.org/vi/mau-sac-ca-nhan"),
)


def _sources(slug: str) -> tuple[Source, ...]:
    colors = ("palette", "avoid")
    return (
        Source(
            id="neobile",
            url="https://neobile.com/en/truecolors/12-seasons-color-palettes/",
            accessed=_ACCESSED,
            supports=colors,
        ),
        Source(
            id="fashiolabs",
            url=f"https://fashiolabs.com/color-analysis/{slug}",
            accessed=_ACCESSED,
            supports=colors,
        ),
        Source(
            id="colorpaletteanalysis",
            url=f"https://www.colorpaletteanalysis.com/learn/seasons/{slug}",
            accessed=_ACCESSED,
            supports=colors,
        ),
        *(
            Source(id=sid, url=url, accessed=_ACCESSED, supports=("name_vi",))
            for sid, url in _VI_SOURCES
        ),
    )


SEASON_TABLE: Mapping[Season, SeasonEntry] = {
    Season.LIGHT_SPRING: SeasonEntry(
        season=Season.LIGHT_SPRING,
        name_en="Light Spring",
        name_vi="Xuân Sáng",
        name_vi_agreed_by=("colorme", "paletadecolores", "seasonpalette"),
        palette=(
            PaletteColor(
                name="Warm Peach",
                hex="#F6B38A",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Light Coral",
                hex="#FF8F7A",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Buttercream",
                hex="#F6D87A",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Warm Mint",
                hex="#A8DCC0",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Warm Pink",
                hex="#F7A8B8",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(name="Apple Green", hex="#A8C97F", agreed_by=("fashiolabs", "neobile")),
            PaletteColor(
                name="Ivory Cream",
                hex="#FFF1D6",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Camel",
                hex="#C9A36A",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Light Aqua", hex="#67BDE0", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Warm Light Gray",
                hex="#CFC3B4",
                agreed_by=("colorpaletteanalysis", "fashiolabs"),
            ),
        ),
        avoid=(
            PaletteColor(
                name="Black",
                hex="#0E0E0E",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Burgundy",
                hex="#5C0F27",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Charcoal", hex="#36454F", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
        ),
        readings=_READINGS,
        sources=_sources("light-spring"),
    ),
    Season.TRUE_SPRING: SeasonEntry(
        season=Season.TRUE_SPRING,
        name_en="True Spring",
        name_vi="Xuân Ấm",
        name_vi_agreed_by=("colorme", "paletadecolores", "wavespeed"),
        palette=(
            PaletteColor(
                name="Coral",
                hex="#F0664B",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Golden Yellow",
                hex="#F5C542",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Kelly Green",
                hex="#4CAF50",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Warm Turquoise",
                hex="#2FBFB0",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Tomato Red",
                hex="#E94B35",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Warm Cream",
                hex="#FFF4D6",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Camel",
                hex="#C49A5E",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Golden Brown", hex="#8A5A30", agreed_by=("colorpaletteanalysis", "neobile")
            ),
            PaletteColor(
                name="Tangerine", hex="#F58231", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Leaf Green", hex="#7FBF3F", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
        ),
        avoid=(
            PaletteColor(
                name="Black",
                hex="#0E0E0E",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Cool Gray",
                hex="#90969C",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Icy Pastels",
                hex="#CBE0EA",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(name="Dusty Rose", hex="#A98184", agreed_by=("fashiolabs", "neobile")),
        ),
        readings=_READINGS,
        sources=_sources("warm-spring"),
    ),
    Season.BRIGHT_SPRING: SeasonEntry(
        season=Season.BRIGHT_SPRING,
        name_en="Bright Spring",
        name_vi="Xuân Rực Rỡ",
        name_vi_agreed_by=("paletadecolores", "wavespeed"),
        palette=(
            PaletteColor(
                name="Hot Coral",
                hex="#FF5E4D",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Turquoise",
                hex="#00B8C8",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Vivid Yellow",
                hex="#FFD400",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Poppy Red",
                hex="#EE3A2F",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Hot Pink",
                hex="#FF3D8B",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Clear Emerald",
                hex="#1FB872",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Bright Cream",
                hex="#FFF7E8",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Camel", hex="#C99A5E", agreed_by=("colorpaletteanalysis", "neobile")
            ),
            PaletteColor(
                name="Clear Navy",
                hex="#1F3A66",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Chartreuse", hex="#C6E33C", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
        ),
        avoid=(
            PaletteColor(
                name="Dusty Rose", hex="#A98483", agreed_by=("colorpaletteanalysis", "neobile")
            ),
            PaletteColor(
                name="Gray Beige",
                hex="#9C9282",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Dusty Sage", hex="#97A78E", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
        ),
        readings=_READINGS,
        sources=_sources("clear-spring"),
    ),
    Season.LIGHT_SUMMER: SeasonEntry(
        season=Season.LIGHT_SUMMER,
        name_en="Light Summer",
        name_vi="Hạ Sáng",
        name_vi_agreed_by=("colorme", "paletadecolores", "seasonpalette"),
        palette=(
            PaletteColor(
                name="Powder Blue",
                hex="#A9C6DE",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Soft Pink",
                hex="#E9B7C7",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Rosewater",
                hex="#DFA0B6",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Seafoam",
                hex="#A6CFC4",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Cool Lavender",
                hex="#B7A7D8",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Blue Gray",
                hex="#8DA0B6",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Soft White",
                hex="#F2F3F5",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(name="Dove Gray", hex="#A9ACB0", agreed_by=("fashiolabs", "neobile")),
            PaletteColor(
                name="Cool Light Gray",
                hex="#C9CBD1",
                agreed_by=("colorpaletteanalysis", "fashiolabs"),
            ),
            PaletteColor(
                name="Soft Navy", hex="#4A5B7A", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Cool Taupe", hex="#B0A6A0", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
        ),
        avoid=(
            PaletteColor(
                name="Orange",
                hex="#E1722B",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Black",
                hex="#0E0E0E",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Mustard",
                hex="#B89327",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(name="Rust", hex="#A94724", agreed_by=("fashiolabs", "neobile")),
        ),
        readings=_READINGS,
        sources=_sources("light-summer"),
    ),
    Season.TRUE_SUMMER: SeasonEntry(
        season=Season.TRUE_SUMMER,
        name_en="True Summer",
        name_vi="Hạ Lạnh",
        name_vi_agreed_by=("colorme", "paletadecolores", "seasonpalette", "wavespeed"),
        palette=(
            PaletteColor(
                name="Slate Blue",
                hex="#667FA3",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Mauve",
                hex="#A9788A",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Soft Teal",
                hex="#4F9C9A",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Rose Pink",
                hex="#C9869A",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Soft Plum", hex="#8A6585", agreed_by=("colorpaletteanalysis", "neobile")
            ),
            PaletteColor(name="Sea Green", hex="#5F9B89", agreed_by=("fashiolabs", "neobile")),
            PaletteColor(
                name="Pewter",
                hex="#8B8F96",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Soft Navy", hex="#384B66", agreed_by=("colorpaletteanalysis", "neobile")
            ),
            PaletteColor(
                name="Taupe-Gray", hex="#9A9088", agreed_by=("colorpaletteanalysis", "neobile")
            ),
            PaletteColor(
                name="Cool White", hex="#F4F5F5", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Soft Burgundy",
                hex="#7B2B45",
                agreed_by=("colorpaletteanalysis", "fashiolabs"),
            ),
        ),
        avoid=(
            PaletteColor(
                name="Orange",
                hex="#E1722B",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(name="Mustard", hex="#B89327", agreed_by=("fashiolabs", "neobile")),
            PaletteColor(name="Gold", hex="#D4A437", agreed_by=("colorpaletteanalysis", "neobile")),
            PaletteColor(
                name="Tomato Red", hex="#E0392A", agreed_by=("colorpaletteanalysis", "neobile")
            ),
            PaletteColor(
                name="Warm Camel", hex="#C19A6B", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
        ),
        readings=_READINGS,
        sources=_sources("cool-summer"),
    ),
    Season.SOFT_SUMMER: SeasonEntry(
        season=Season.SOFT_SUMMER,
        name_en="Soft Summer",
        name_vi="Hạ Dịu",
        name_vi_agreed_by=("colorme", "paletadecolores", "seasonpalette", "wavespeed"),
        palette=(
            PaletteColor(
                name="Dusty Rose",
                hex="#C894A0",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Sage Green",
                hex="#97A78E",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Mauve",
                hex="#A88098",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Grayed Blue",
                hex="#7E93A8",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Smoky Teal", hex="#6F9C9A", agreed_by=("colorpaletteanalysis", "neobile")
            ),
            PaletteColor(
                name="Soft Mauve",
                hex="#A98998",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Greige",
                hex="#ABA496",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Soft Taupe",
                hex="#9C9082",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(name="Dove Gray", hex="#AEB0AC", agreed_by=("fashiolabs", "neobile")),
            PaletteColor(
                name="Denim Blue", hex="#62788F", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Muted Plum", hex="#6E4F63", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Slate", hex="#55606B", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
        ),
        avoid=(
            PaletteColor(
                name="Neon",
                hex="#E6FF2E",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Black",
                hex="#000000",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="White",
                hex="#FFFFFF",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Orange",
                hex="#FF6A1F",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
        ),
        readings=_READINGS,
        sources=_sources("soft-summer"),
    ),
    Season.SOFT_AUTUMN: SeasonEntry(
        season=Season.SOFT_AUTUMN,
        name_en="Soft Autumn",
        name_vi="Thu Dịu",
        name_vi_agreed_by=("colorme", "paletadecolores", "seasonpalette", "wavespeed"),
        palette=(
            PaletteColor(
                name="Olive",
                hex="#7C7A4A",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Camel",
                hex="#B88957",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Dusty Teal",
                hex="#5E8C86",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(name="Sage Green", hex="#8C9A6E", agreed_by=("fashiolabs", "neobile")),
            PaletteColor(name="Warm Taupe", hex="#A8927A", agreed_by=("fashiolabs", "neobile")),
            PaletteColor(
                name="Oyster",
                hex="#E7D8C3",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Soft Brown",
                hex="#8A6E54",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(name="Oatmeal", hex="#D8C9AC", agreed_by=("fashiolabs", "neobile")),
            PaletteColor(
                name="Terracotta", hex="#C97064", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
        ),
        avoid=(
            PaletteColor(
                name="Black",
                hex="#0E0E0E",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="White", hex="#FFFFFF", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Icy Blue",
                hex="#BBD6E8",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(name="Neon", hex="#E6FF2E", agreed_by=("colorpaletteanalysis", "neobile")),
            PaletteColor(
                name="Fuchsia", hex="#FF00FF", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Icy Pink", hex="#E6C7D2", agreed_by=("colorpaletteanalysis", "neobile")
            ),
        ),
        readings=_READINGS,
        sources=_sources("soft-autumn"),
    ),
    Season.TRUE_AUTUMN: SeasonEntry(
        season=Season.TRUE_AUTUMN,
        name_en="True Autumn",
        name_vi="Thu Ấm",
        name_vi_agreed_by=("colorme", "paletadecolores", "seasonpalette", "wavespeed"),
        palette=(
            PaletteColor(
                name="Rust",
                hex="#A8542E",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Copper",
                hex="#B46A32",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Olive",
                hex="#6B7134",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Mustard",
                hex="#C99718",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Warm Teal",
                hex="#356F64",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Pumpkin",
                hex="#D2761E",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Chocolate Brown",
                hex="#5A3D26",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Golden Tan",
                hex="#C78F4E",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Warm Cream",
                hex="#F2E1C2",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Brick Red", hex="#9B3A2E", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Forest Green", hex="#2F5D3A", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
        ),
        avoid=(
            PaletteColor(
                name="Icy Blue", hex="#BBD6E8", agreed_by=("colorpaletteanalysis", "neobile")
            ),
            PaletteColor(name="Icy Pink", hex="#E6C7D2", agreed_by=("fashiolabs", "neobile")),
            PaletteColor(
                name="Black",
                hex="#0E0E0E",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Cool Gray", hex="#A9AFB6", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
        ),
        readings=_READINGS,
        sources=_sources("warm-autumn"),
    ),
    Season.DEEP_AUTUMN: SeasonEntry(
        season=Season.DEEP_AUTUMN,
        name_en="Deep Autumn",
        name_vi="Thu Đậm",
        name_vi_agreed_by=("colorme", "wavespeed"),
        palette=(
            PaletteColor(
                name="Brick Red",
                hex="#8E2F27",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Chocolate",
                hex="#4A2C1D",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Dark Olive",
                hex="#4B4F26",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Burnt Orange",
                hex="#B24A24",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Forest",
                hex="#24422C",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Amber Gold",
                hex="#C78319",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Dark Chocolate", hex="#3A2818", agreed_by=("colorpaletteanalysis", "neobile")
            ),
            PaletteColor(
                name="Warm Charcoal", hex="#3A332C", agreed_by=("colorpaletteanalysis", "neobile")
            ),
            PaletteColor(
                name="Warm Sand", hex="#E8D4B0", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Deep Camel", hex="#8C6A3F", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Warm Burgundy",
                hex="#6B1F2E",
                agreed_by=("colorpaletteanalysis", "fashiolabs"),
            ),
            PaletteColor(
                name="Dark Teal", hex="#0A5B5A", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
        ),
        avoid=(
            PaletteColor(
                name="Pale Pink",
                hex="#F0D6DC",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Icy Blue",
                hex="#C6D8E6",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(name="Neon", hex="#E6FF2E", agreed_by=("fashiolabs", "neobile")),
        ),
        readings=_READINGS,
        sources=_sources("deep-autumn"),
    ),
    Season.DEEP_WINTER: SeasonEntry(
        season=Season.DEEP_WINTER,
        name_en="Deep Winter",
        name_vi="Đông Đậm",
        name_vi_agreed_by=("colorme", "wavespeed"),
        palette=(
            PaletteColor(
                name="Cool Burgundy",
                hex="#5C0F27",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Deep Emerald",
                hex="#06553F",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="True Red",
                hex="#B00030",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Cool Espresso",
                hex="#2B2529",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Dark Navy",
                hex="#10203F",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Black",
                hex="#000000",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(name="Charcoal", hex="#27282B", agreed_by=("fashiolabs", "neobile")),
            PaletteColor(
                name="True White",
                hex="#FFFFFF",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Deep Plum", hex="#4A1E45", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Forest Green", hex="#10402C", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Icy Blue", hex="#C9DCEA", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
        ),
        avoid=(
            PaletteColor(
                name="Mustard",
                hex="#B89327",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Orange", hex="#E1722B", agreed_by=("colorpaletteanalysis", "neobile")
            ),
            PaletteColor(
                name="Beige", hex="#D8C6A8", agreed_by=("colorpaletteanalysis", "neobile")
            ),
            PaletteColor(
                name="Camel", hex="#C19A6B", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Peach", hex="#FFCBA4", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Dusty Sage", hex="#A0A889", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
        ),
        readings=_READINGS,
        sources=_sources("deep-winter"),
    ),
    Season.TRUE_WINTER: SeasonEntry(
        season=Season.TRUE_WINTER,
        name_en="True Winter",
        name_vi="Đông Lạnh",
        name_vi_agreed_by=("colorme", "paletadecolores", "seasonpalette", "wavespeed"),
        palette=(
            PaletteColor(
                name="True Red",
                hex="#C4002F",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="True Blue",
                hex="#0047AB",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Cool Emerald",
                hex="#0A8254",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Fuchsia", hex="#C81F7A", agreed_by=("colorpaletteanalysis", "neobile")
            ),
            PaletteColor(
                name="Icy Pink",
                hex="#F2C9DA",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Black",
                hex="#000000",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Pure White",
                hex="#FFFFFF",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(name="True Gray", hex="#8C8E90", agreed_by=("fashiolabs", "neobile")),
            PaletteColor(
                name="Navy", hex="#14203C", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Cool Burgundy",
                hex="#6B0F2B",
                agreed_by=("colorpaletteanalysis", "fashiolabs"),
            ),
        ),
        avoid=(
            PaletteColor(
                name="Orange",
                hex="#E1722B",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(name="Mustard", hex="#B89327", agreed_by=("fashiolabs", "neobile")),
            PaletteColor(
                name="Camel", hex="#C19A6B", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Peach", hex="#F2B68C", agreed_by=("colorpaletteanalysis", "neobile")
            ),
        ),
        readings=_READINGS,
        sources=_sources("cool-winter"),
    ),
    Season.BRIGHT_WINTER: SeasonEntry(
        season=Season.BRIGHT_WINTER,
        name_en="Bright Winter",
        name_vi="Đông Rực Rỡ",
        name_vi_agreed_by=("paletadecolores", "wavespeed"),
        palette=(
            PaletteColor(
                name="Hot Pink",
                hex="#FF2D95",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Electric Blue",
                hex="#0066FF",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="True Red",
                hex="#D6172A",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Emerald",
                hex="#009B72",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Bright Purple",
                hex="#6A1FC8",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Bright White",
                hex="#FFFFFF",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Black",
                hex="#000000",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Navy", hex="#101C42", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Bright Turquoise",
                hex="#00C2CB",
                agreed_by=("colorpaletteanalysis", "fashiolabs"),
            ),
            PaletteColor(
                name="Lemon Yellow", hex="#F4E04D", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
        ),
        avoid=(
            PaletteColor(
                name="Dusty Rose",
                hex="#B98C8C",
                agreed_by=("colorpaletteanalysis", "fashiolabs", "neobile"),
            ),
            PaletteColor(
                name="Olive", hex="#7A7E4A", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Warm Beige", hex="#BFA078", agreed_by=("colorpaletteanalysis", "fashiolabs")
            ),
            PaletteColor(
                name="Muted Dull Gray", hex="#9C9686", agreed_by=("colorpaletteanalysis", "neobile")
            ),
        ),
        readings=_READINGS,
        sources=_sources("clear-winter"),
    ),
}


def season_entry(season: Season | str) -> SeasonEntry:
    """Look up a Season by enum member or snake_case id; ``ValueError`` for an unknown id."""
    return SEASON_TABLE[Season(season)]
