import type { components } from "@/lib/api/schema";
import type { Language } from "@/lib/i18n/messages";

// Season names stay English (ADR 0002); the Vietnamese name follows in brackets in Vietnamese.
export function seasonName(
  season: { name_en: string; name_vi: string },
  language: Language,
): string {
  return language === "vi"
    ? `${season.name_en} (${season.name_vi})`
    : season.name_en;
}

type SeasonId = components["schemas"]["Season"];

export const SEASON_IDS: SeasonId[] = [
  "light_spring",
  "true_spring",
  "bright_spring",
  "light_summer",
  "true_summer",
  "soft_summer",
  "soft_autumn",
  "true_autumn",
  "deep_autumn",
  "deep_winter",
  "true_winter",
  "bright_winter",
];

/** English Season name from its id: "soft_autumn" -> "Soft Autumn". */
export function englishSeasonName(season: SeasonId): string {
  return season
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}
