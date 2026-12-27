"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { useT } from "@/lib/i18n/language";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { Icon } from "./ui/Icon";
import { Typography } from "./ui/Typography";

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
    <section className="flex flex-col gap-gutter-lg">
      <Typography as="h1" variant="display">
        {t("settings.title")}
      </Typography>
      <Card className="flex flex-col gap-gutter-md">
        {confirming ? (
          <>
            <Typography variant="body">{t("settings.deleteAllAsk")}</Typography>
            <div className="flex gap-gutter-sm">
              <Button
                data-testid="delete-all-confirm"
                onClick={() => void deleteAll().catch(() => setFailed(true))}
              >
                {t("settings.deleteAllConfirm")}
              </Button>
              <Button variant="secondary" onClick={() => setConfirming(false)}>
                {t("profiles.cancel")}
              </Button>
            </div>
          </>
        ) : (
          <Button
            variant="secondary"
            icon={<Icon name="trash" />}
            data-testid="delete-all"
            onClick={() => setConfirming(true)}
          >
            {t("settings.deleteAll")}
          </Button>
        )}
        {failed && (
          <Typography
            variant="body"
            size="md"
            role="alert"
            className="text-error"
          >
            {t("common.error")}
          </Typography>
        )}
      </Card>
      <Button variant="secondary" href="/">
        {t("settings.back")}
      </Button>
    </section>
  );
}
