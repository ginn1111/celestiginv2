"use client";

import { useEffect } from "react";
import { setLanguage, useLanguage, useT } from "@/lib/i18n/language";
import { LANGUAGES } from "@/lib/i18n/messages";

export function LanguageSwitch() {
  const language = useLanguage();
  const t = useT();

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <div role="group" aria-label={t("language.label")}>
      {LANGUAGES.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={l === language}
          onClick={() => setLanguage(l)}
        >
          {t(`language.${l}`)}
        </button>
      ))}
    </div>
  );
}
