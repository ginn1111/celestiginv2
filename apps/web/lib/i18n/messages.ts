// Every user-facing string lives here, once per language. Season names are not
// translated (ADR 0002): keep them out of these tables or write them in English.
export const LANGUAGES = ["vi", "en"] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = "vi";

export const messages = {
  vi: {
    "home.tagline": "Gợi ý trang phục hợp với mùa màu cá nhân của bạn",
    "language.label": "Ngôn ngữ",
    "language.vi": "Tiếng Việt",
    "language.en": "English",
  },
  en: {
    "home.tagline": "Outfit ideas for your personal color season",
    "language.label": "Language",
    "language.vi": "Tiếng Việt",
    "language.en": "English",
  },
} as const satisfies Record<Language, Record<string, string>>;

export type MessageKey = keyof (typeof messages)["vi"];
