"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import { useT } from "@/lib/i18n/language";

// A returning visitor lands on their Active Profile; everyone else sees the start screen.
export function HomeContent() {
  const t = useT();
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .GET("/api/profiles/active")
      .then(({ data }) => {
        if (cancelled) return;
        if (data?.profile) router.replace("/season");
        else setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <>
      <p>{t("home.tagline")}</p>
      {ready && (
        <section>
          <h2>{t("start.title")}</h2>
          <button type="button" onClick={() => router.push("/selfie")}>
            {t("start.selfie")}
          </button>
          <Link href="/quiz">{t("start.quiz")}</Link>
        </section>
      )}
      <Link href="/settings">{t("settings.link")}</Link>
    </>
  );
}
