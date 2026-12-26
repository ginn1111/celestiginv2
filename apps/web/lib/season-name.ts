import type { components } from "@/lib/api/schema";
import type { Language } from "@/lib/i18n/messages";

/** A Season's id and names, as `GET /api/seasons` (the Season table) serves them. */
export type SeasonEntry = components["schemas"]["SeasonName"];

// Season names stay English (ADR 0002); the Vietnamese name follows in brackets in Vietnamese.
export function seasonName(
  season: { name_en: string; name_vi: string },
  language: Language,
): string {
  return language === "vi"
    ? `${season.name_en} (${season.name_vi})`
    : season.name_en;
}
