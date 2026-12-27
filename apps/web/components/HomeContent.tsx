"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import { useT } from "@/lib/i18n/language";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { Icon } from "./ui/Icon";
import { Typography } from "./ui/Typography";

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
      <Typography variant="body" className="text-on-surface-variant">
        {t("home.tagline")}
      </Typography>
      {/* Laid out while the Active Profile loads, so the page does not jump when it appears. */}
      <section
        aria-hidden={!ready}
        className={`flex flex-col gap-gutter-md ${ready ? "" : "invisible"}`}
      >
        <Typography as="h2" variant="display" size="md">
          {t("start.title")}
        </Typography>
        <Button
          variant="with-icon"
          icon={<Icon name="camera" />}
          onClick={() => router.push("/selfie")}
        >
          {t("start.selfie")}
        </Button>
        <Card variant="interactive" href="/quiz">
          <Typography variant="body" size="md">
            {t("start.quiz")}
          </Typography>
          <Icon name="arrow" />
        </Card>
      </section>
      <Button variant="secondary" href="/settings">
        {t("settings.link")}
      </Button>
    </>
  );
}
