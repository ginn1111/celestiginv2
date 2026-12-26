"use client";

import { useT } from "@/lib/i18n/language";

export function HomeContent() {
  const t = useT();
  return <p>{t("home.tagline")}</p>;
}
