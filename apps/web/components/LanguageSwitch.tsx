"use client";

import { useEffect } from "react";
import { setLanguage, useLanguage, useT } from "@/lib/i18n/language";
import { LANGUAGES } from "@/lib/i18n/messages";
import { Tabs } from "./ui/Tabs";

export function LanguageSwitch() {
  const language = useLanguage();
  const t = useT();

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <Tabs
      className="self-end"
      label={t("language.label")}
      tabs={LANGUAGES.map((l) => ({ id: l, label: t(`language.${l}`) }))}
      value={language}
      onChange={setLanguage}
    />
  );
}
