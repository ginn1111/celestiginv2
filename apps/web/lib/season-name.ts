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
