"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { useT } from "@/lib/i18n/language";

export function Settings() {
  const t = useT();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);

  async function deleteAll() {
    setFailed(false);
    const { response } = await api.DELETE("/api/me/data");
    if (!response.ok) {
      setFailed(true);
      return;
    }
    router.push("/");
  }

  return (
    <section>
      <h1>{t("settings.title")}</h1>
      {confirming ? (
        <p>
          {t("settings.deleteAllAsk")}{" "}
          <button
            type="button"
            data-testid="delete-all-confirm"
            onClick={() => void deleteAll().catch(() => setFailed(true))}
          >
            {t("settings.deleteAllConfirm")}
          </button>{" "}
          <button type="button" onClick={() => setConfirming(false)}>
            {t("profiles.cancel")}
          </button>
        </p>
      ) : (
        <button
          type="button"
          data-testid="delete-all"
          onClick={() => setConfirming(true)}
        >
          {t("settings.deleteAll")}
        </button>
      )}
      {failed && <p role="alert">{t("common.error")}</p>}
      <p>
        <Link href="/">{t("settings.back")}</Link>
      </p>
    </section>
  );
}
